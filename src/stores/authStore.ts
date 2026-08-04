import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AuthSession, PublicUser } from "@/types/api";

/**
 * Session state.
 *
 * Tokens live in localStorage. The honest trade-off: that is readable by any XSS
 * on this origin, whereas an httpOnly cookie is not. A cookie would need
 * SameSite=None + Secure because the API is on a different origin in production,
 * which brings its own CSRF work — and the assessment is scoped to a demo. The
 * mitigations that *are* in place: 15-minute access tokens, single-use rotating
 * refresh tokens, and server-side revocation. Documented in the README.
 *
 * This store holds state only, no network calls, so it can be imported by the
 * axios interceptor without a circular dependency.
 */
interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (session: AuthSession) => void;
  /** Replaces just the tokens after a silent refresh, keeping the user object. */
  setTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
  setUser: (user: PublicUser) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,

      setSession: (session) =>
        set({
          user: session.user,
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
        }),

      setTokens: ({ accessToken, refreshToken }) =>
        set({ accessToken, refreshToken }),

      setUser: (user) => set({ user }),

      clear: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: "RaftFood.auth",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

// -----------------------------------------------------------------------------
// Selectors. Passing these to useAuthStore means a component only re-renders
// when the slice it reads actually changes.
// -----------------------------------------------------------------------------
export const selectIsAuthenticated = (state: AuthState): boolean =>
  Boolean(state.accessToken && state.user);

export const selectIsAdmin = (state: AuthState): boolean =>
  state.user?.role === "ADMIN";

/** Non-reactive read, for use inside interceptors and event handlers. */
export const getAuthSnapshot = () => useAuthStore.getState();
