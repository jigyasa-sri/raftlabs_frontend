import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useOrderStream } from '@/hooks/useOrderStream';
import { authApi } from '@/api/endpoints';
import { ApiError } from '@/lib/apiClient';
import { disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/authStore';
import { MenuPage } from '@/pages/MenuPage';
import { useTheme } from '@/hooks/useTheme';

/**
 * Route-level code splitting.
 *
 * MenuPage is the landing route and stays in the main bundle — lazy-loading it
 * would add a spinner to the very first paint. Everything else is deferred, which
 * keeps react-hook-form, zod and the Radix dialog/select primitives out of the
 * initial download for a visitor who only browses the menu.
 */
const CheckoutPage = lazy(() =>
  import('@/pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
);
const OrdersPage = lazy(() =>
  import('@/pages/OrdersPage').then((module) => ({ default: module.OrdersPage })),
);
const OrderTrackingPage = lazy(() =>
  import('@/pages/OrderTrackingPage').then((module) => ({ default: module.OrderTrackingPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
);

export function App() {
  // Mounted once here so the socket lives for the whole session rather than
  // being torn down and re-established on every navigation.
  const { status: streamStatus } = useOrderStream();

  useSessionRevalidation();

  // Applies the stored theme class on first paint.
  useTheme();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar streamStatus={streamStatus} />

      <div className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/menu" replace />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Anything that touches an order needs a session. */}
            <Route element={<ProtectedRoute />}>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:orderId" element={<OrderTrackingPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>

      <footer className="text-muted-foreground border-t px-4 py-6 text-center text-xs">
        RaftLabs · Order Management demo
      </footer>

      <Toaster
        position="top-center"
        richColors
        closeButton
        // Inherits the app's tokens instead of shipping its own palette.
        toastOptions={{
          classNames: {
            toast: 'bg-card text-card-foreground border-border',
          },
        }}
      />
    </div>
  );
}

/**
 * Shown while a route chunk downloads. Deliberately minimal: a full skeleton
 * here would flash for the few milliseconds a cached chunk takes to resolve.
 */
function RouteFallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
      <Loader2 className="text-muted-foreground size-6 animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

/**
 * Confirms a rehydrated session is still valid.
 *
 * The auth store persists to localStorage, so on a fresh load the app believes it
 * is signed in before talking to the server. This checks once against /auth/me:
 * if the account was deactivated or the tokens revoked, the stale session is
 * cleared rather than every subsequent request failing individually.
 *
 * A 401 here is already handled by the axios interceptor, which attempts one
 * silent refresh first — so reaching the catch means the refresh token is dead
 * too.
 */
function useSessionRevalidation(): void {
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    authApi
      .me()
      .then((user) => {
        if (!cancelled) useAuthStore.getState().setUser(user);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Only an auth failure invalidates the session. A network blip or a 500
        // must not sign the user out.
        if (error instanceof ApiError && error.isAuthError) {
          useAuthStore.getState().clear();
          disconnectSocket();
        }
      });

    return () => {
      cancelled = true;
    };
    // Deliberately keyed on the token: a refresh mints a new one, and
    // re-validating then is cheap and correct.
  }, [accessToken]);
}
