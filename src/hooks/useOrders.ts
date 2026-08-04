import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { ordersApi } from '@/api/endpoints';
import { ApiError } from '@/lib/apiClient';
import { useCartStore } from '@/stores/cartStore';
import type { Order, OrderStats, OrderStatus, Pagination, PlaceOrderPayload } from '@/types/api';

export const orderKeys = {
  all: ['orders'] as const,
  list: (params: { status?: OrderStatus; scope?: 'mine' | 'all' }) =>
    ['orders', 'list', params] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
  stats: (scope: 'mine' | 'all') => ['orders', 'stats', scope] as const,
  statuses: ['orders', 'statuses'] as const,
};

export function useOrders(
  params: { status?: OrderStatus | undefined; scope?: 'mine' | 'all' } = {},
): UseQueryResult<{ items: Order[]; pagination: Pagination | undefined }> {
  return useQuery({
    queryKey: orderKeys.list({
      ...(params.status ? { status: params.status } : {}),
      scope: params.scope ?? 'mine',
    }),
    queryFn: () => ordersApi.list(params),
    // Socket pushes keep this fresh, so no polling interval is needed. The short
    // staleTime just avoids a refetch storm when several components mount at once.
    staleTime: 5_000,
    placeholderData: (previous) => previous,
  });
}

export function useOrder(id: string | undefined): UseQueryResult<Order> {
  return useQuery({
    queryKey: orderKeys.detail(id ?? 'none'),
    queryFn: () => ordersApi.byId(id!),
    enabled: Boolean(id),
    staleTime: 5_000,
    // A 403/404 will never succeed on retry, so failing fast shows the error
    // instead of spinning for several seconds.
    retry: (failureCount, error) =>
      error instanceof ApiError && error.status >= 400 && error.status < 500
        ? false
        : failureCount < 2,
  });
}

export function useOrderStats(scope: 'mine' | 'all' = 'mine'): UseQueryResult<OrderStats> {
  return useQuery({
    queryKey: orderKeys.stats(scope),
    queryFn: () => ordersApi.stats(scope),
    staleTime: 15_000,
  });
}

export function usePlaceOrder(): UseMutationResult<Order, Error, PlaceOrderPayload> {
  const queryClient = useQueryClient();
  const clearCart = useCartStore((state) => state.clear);

  return useMutation({
    mutationFn: ordersApi.place,
    onSuccess: (order) => {
      // Seed the detail cache so the tracking page renders instantly on
      // navigation instead of showing a spinner for a round trip.
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      clearCart();
    },
    // Errors are surfaced by the checkout form, which maps field issues onto
    // inputs; a toast here as well would double-report the same problem.
  });
}

export function useCancelOrder(): UseMutationResult<
  Order,
  Error,
  { id: string; reason?: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }) => ordersApi.cancel(id, reason),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      toast.success(`Order ${order.orderNumber} cancelled`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : 'Could not cancel the order. Please try again.',
      );
    },
  });
}

/** Admin: push an order to its next status without waiting for the simulator. */
export function useAdvanceOrder(): UseMutationResult<Order, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ordersApi.advance,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      toast.success(`${order.orderNumber} → ${order.statusLabel}`);
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'Could not advance the order.');
    },
  });
}

export function useOrderStatuses() {
  return useQuery({
    queryKey: orderKeys.statuses,
    queryFn: ordersApi.statuses,
    staleTime: Infinity, // Static reference data.
  });
}
