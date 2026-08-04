/**
 * Runtime configuration from Vite env vars.
 *
 * In development both values are empty, and Vite's dev proxy forwards /api and
 * /socket.io to localhost:4000 — same origin, so no CORS and no config to set up
 * before `npm run dev` works.
 */
const rawApiUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL ?? '').trim().replace(/\/+$/, '');
console.log('VITE_API_URL', rawApiUrl, 'VITE_SOCKET_URL', rawSocketUrl);

export const config = {
  /** Origin of the API, or '' to use the current origin (dev proxy). */
  apiOrigin: rawApiUrl,
  /** Versioned base path all REST calls hang off. */
  apiBaseUrl: `${rawApiUrl}/api/v1`,
  /**
   * Socket.IO connects to an *origin*, not a path. Falls back to the API origin,
   * then to the page's own origin so the dev proxy handles the upgrade.
   */
  socketUrl: rawSocketUrl || rawApiUrl || undefined,
  isProduction: import.meta.env.PROD,
} as const;
