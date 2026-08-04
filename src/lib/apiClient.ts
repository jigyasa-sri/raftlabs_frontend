import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { config } from './config';
import { getAuthSnapshot, useAuthStore } from '@/stores/authStore';
import type { ApiErrorBody, ApiSuccess, Pagination } from '@/types/api';

/**
 * A failed API call, normalised.
 *
 * Components should never have to inspect an AxiosError: `error.message` is
 * always something a user can read, and `fieldIssues` maps straight onto form
 * fields, so a server-side validation failure highlights the same input the
 * client-side schema would have.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: Array<{ field: string; message: string }>;
  readonly retryAfterSeconds: number | undefined;
  readonly requestId: string | undefined;

  constructor(
    status: number,
    code: string,
    message: string,
    options: {
      issues?: Array<{ field: string; message: string }>;
      retryAfterSeconds?: number;
      requestId?: string;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.issues = options.issues ?? [];
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.requestId = options.requestId;
  }

  /** `{ fieldName: message }`, ready for react-hook-form's setError. */
  get fieldIssues(): Record<string, string> {
    return Object.fromEntries(this.issues.map((issue) => [issue.field, issue.message]));
  }

  get isAuthError(): boolean {
    return this.status === 401;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

export const http: AxiosInstance = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

// -----------------------------------------------------------------------------
// Request: attach the access token
// -----------------------------------------------------------------------------
http.interceptors.request.use((request: InternalAxiosRequestConfig) => {
  const { accessToken } = getAuthSnapshot();
  if (accessToken && !request.headers.Authorization) {
    request.headers.Authorization = `Bearer ${accessToken}`;
  }
  return request;
});

// -----------------------------------------------------------------------------
// Response: normalise errors, and refresh an expired token once
// -----------------------------------------------------------------------------

/**
 * Shared refresh promise.
 *
 * Without single-flighting, a page that fires four queries on mount would send
 * four refresh requests. Since refresh tokens are single-use, the first would
 * succeed and the rest would 401 and log the user out — so this is a
 * correctness fix, not just an optimisation.
 */
let refreshInFlight: Promise<string | null> | null = null;

/** Endpoints where a 401 is the answer, not a signal to refresh. */
const NO_RETRY_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getAuthSnapshot();
  if (!refreshToken) return null;

  try {
    // A bare axios call, so this request does not re-enter these interceptors.
    const response = await axios.post<ApiSuccess<{ accessToken: string; refreshToken: string }>>(
      `${config.apiBaseUrl}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 15_000 },
    );

    const tokens = response.data.data;
    useAuthStore.getState().setTokens(tokens);
    return tokens.accessToken;
  } catch {
    // The refresh token is dead. Clearing the store makes ProtectedRoute
    // redirect to /login on the next render.
    useAuthStore.getState().clear();
    return null;
  }
}

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!(error instanceof AxiosError)) {
      throw new ApiError(0, 'UNKNOWN', 'Something went wrong. Please try again.');
    }

    const request = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    // No response at all: offline, DNS failure, CORS rejection, or a timeout.
    if (!error.response) {
      const message =
        error.code === 'ECONNABORTED'
          ? 'The request timed out. Please check your connection and try again.'
          : 'Cannot reach the server. Is the API running?';
      throw new ApiError(0, 'NETWORK_ERROR', message);
    }

    const { status, data, headers } = error.response;
    const body = data as ApiErrorBody | undefined;

    // Try exactly one silent refresh on a 401.
    const isRetryable =
      status === 401 &&
      request &&
      !request._retried &&
      !NO_RETRY_PATHS.some((path) => request.url?.includes(path));

    if (isRetryable) {
      request._retried = true;

      refreshInFlight ??= refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });

      const freshToken = await refreshInFlight;

      if (freshToken) {
        request.headers.Authorization = `Bearer ${freshToken}`;
        return http.request(request);
      }
    }

    throw new ApiError(
      status,
      body?.error?.code ?? 'UNKNOWN',
      body?.error?.message ?? fallbackMessage(status),
      {
        ...(body?.error?.issues ? { issues: body.error.issues } : {}),
        ...(body?.error?.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: body.error.retryAfterSeconds }
          : Number(headers['retry-after'])
            ? { retryAfterSeconds: Number(headers['retry-after']) }
            : {}),
        ...(body?.error?.requestId ? { requestId: body.error.requestId } : {}),
      },
    );
  },
);

function fallbackMessage(status: number): string {
  if (status >= 500) return 'The server had a problem. Please try again in a moment.';
  if (status === 404) return 'That could not be found.';
  if (status === 403) return 'You do not have permission to do that.';
  return 'The request could not be completed.';
}

// -----------------------------------------------------------------------------
// Typed helpers. Every call site gets `data` unwrapped from the envelope, so no
// component ever writes `response.data.data`.
// -----------------------------------------------------------------------------
export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await http.get<ApiSuccess<T>>(url, config);
  return response.data.data;
}

/** For list endpoints, where pagination lives alongside the rows. */
export async function apiGetPage<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<{ items: T; pagination: Pagination | undefined }> {
  const response = await http.get<ApiSuccess<T>>(url, config);
  return { items: response.data.data, pagination: response.data.meta?.pagination };
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await http.post<ApiSuccess<T>>(url, body, config);
  return response.data?.data;
}

export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  const response = await http.put<ApiSuccess<T>>(url, body);
  return response.data.data;
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const response = await http.patch<ApiSuccess<T>>(url, body);
  return response.data.data;
}
