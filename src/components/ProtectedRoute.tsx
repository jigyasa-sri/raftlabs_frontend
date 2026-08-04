import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore';

/**
 * Gate for signed-in routes.
 *
 * The attempted location is passed along in router state so LoginPage can send
 * the user back where they were going — a customer who clicks "checkout" and gets
 * bounced to sign-in should land on checkout, not the menu.
 *
 * `replace` keeps the redirect out of history, so the browser back button does
 * not drop them into the same redirect loop.
 */
export function ProtectedRoute() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
