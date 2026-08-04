import { useCallback } from 'react';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi } from '@/api/endpoints';
import { disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import type { AuthSession } from '@/types/api';

/**
 * Sign-in / sign-up / sign-out.
 *
 * Errors are returned to the caller rather than toasted here, so the login form
 * can render "Incorrect email or password" against the fields — a toast for a
 * form error is easy to miss and disappears while the user is still reading it.
 */
export function useLogin(): UseMutationResult<
  AuthSession,
  Error,
  { email: string; password: string }
> {
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: setSession,
  });
}

export function useRegister(): UseMutationResult<
  AuthSession,
  Error,
  { email: string; password: string; fullName: string; phone?: string }
> {
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: setSession,
  });
}

export function useLogout(): () => Promise<void> {
  const queryClient = useQueryClient();
  const clearCart = useCartStore((state) => state.clear);

  return useCallback(async () => {
    const { refreshToken, clear } = useAuthStore.getState();

    // Clear local state first, and unconditionally. If the network call fails the
    // user must still end up signed out locally — the alternative is being stuck
    // in a session they asked to leave.
    clear();
    clearCart();
    disconnectSocket();
    queryClient.clear();

    try {
      await authApi.logout(refreshToken);
    } catch {
      // The refresh token expires on its own; nothing useful to tell the user.
    }

    toast.success('Signed out');
  }, [clearCart, queryClient]);
}
