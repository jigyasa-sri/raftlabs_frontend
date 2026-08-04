import { apiGet, apiGetPage, apiPatch, apiPost, apiPut } from '@/lib/apiClient';
import type {
  AuthSession,
  MenuCategory,
  MenuItem,
  Order,
  OrderStats,
  OrderStatus,
  Pagination,
  PlaceOrderPayload,
  PricingRules,
  PublicUser,
  StatusCatalogEntry,
} from '@/types/api';

/**
 * Every HTTP call the app makes, in one place.
 *
 * Hooks and components import from here rather than reaching for axios, so the
 * URL surface is greppable and a route change on the server is a single edit.
 */

export const authApi = {
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }): Promise<AuthSession> => apiPost<AuthSession>('/auth/register', payload),

  login: (payload: { email: string; password: string }): Promise<AuthSession> =>
    apiPost<AuthSession>('/auth/login', payload),

  logout: (refreshToken: string | null): Promise<void> =>
    apiPost<void>('/auth/logout', { refreshToken }),

  me: (): Promise<PublicUser> => apiGet<PublicUser>('/auth/me'),
};

export const menuApi = {
  list: (params: {
    category?: string | undefined;
    search?: string | undefined;
    limit?: number;
    offset?: number;
    includeUnavailable?: boolean;
  }): Promise<{ items: MenuItem[]; pagination: Pagination | undefined }> =>
    apiGetPage<MenuItem[]>('/menu', {
      params: {
        ...(params.category ? { category: params.category } : {}),
        ...(params.search ? { search: params.search } : {}),
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
        // The API expects the string 'true'/'false' on the query string.
        ...(params.includeUnavailable ? { includeUnavailable: 'true' } : {}),
      },
    }),

  categories: (): Promise<MenuCategory[]> => apiGet<MenuCategory[]>('/menu/categories'),

  byId: (id: string): Promise<MenuItem> => apiGet<MenuItem>(`/menu/${id}`),

  setAvailability: (id: string, isAvailable: boolean): Promise<MenuItem> =>
    apiPatch<MenuItem>(`/menu/${id}/availability`, { isAvailable }),

  upsert: (payload: {
    slug: string;
    name: string;
    description: string;
    price: number;
    categorySlug: string;
    imageUrl?: string | null;
  }): Promise<MenuItem> => apiPut<MenuItem>('/menu', payload),
};

export const ordersApi = {
  statuses: (): Promise<StatusCatalogEntry[]> => apiGet<StatusCatalogEntry[]>('/orders/statuses'),

  pricing: (): Promise<PricingRules> => apiGet<PricingRules>('/orders/pricing'),

  place: (payload: PlaceOrderPayload): Promise<Order> => apiPost<Order>('/orders', payload),

  list: (params: {
    status?: OrderStatus | undefined;
    scope?: 'mine' | 'all';
    limit?: number;
    offset?: number;
  } = {}): Promise<{ items: Order[]; pagination: Pagination | undefined }> =>
    apiGetPage<Order[]>('/orders', {
      params: {
        ...(params.status ? { status: params.status } : {}),
        scope: params.scope ?? 'mine',
        limit: params.limit ?? 20,
        offset: params.offset ?? 0,
      },
    }),

  byId: (id: string): Promise<Order> => apiGet<Order>(`/orders/${id}`),

  stats: (scope: 'mine' | 'all' = 'mine'): Promise<OrderStats> =>
    apiGet<OrderStats>('/orders/stats', { params: { scope } }),

  cancel: (id: string, reason?: string): Promise<Order> =>
    apiPost<Order>(`/orders/${id}/cancel`, reason ? { reason } : {}),

  /** Admin only — skips the simulator's timer. */
  advance: (id: string): Promise<Order> => apiPost<Order>(`/orders/${id}/advance`),

  updateStatus: (id: string, status: OrderStatus, note?: string): Promise<Order> =>
    apiPatch<Order>(`/orders/${id}/status`, { status, ...(note ? { note } : {}) }),
};
