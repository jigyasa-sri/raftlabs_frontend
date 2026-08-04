import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import {
  SOCKET_EVENTS,
  getSocket,
  type OrderSubscribedPayload,
  type OrderUpdatedPayload,
} from '@/lib/socket';
import { orderKeys } from './useOrders';
import type { Order } from '@/types/api';

export type StreamStatus = 'connecting' | 'live' | 'offline' | 'unauthenticated';

/**
 * Keeps the React Query cache in sync with server pushes.
 *
 * Mounted once, high in the tree. Every signed-in socket automatically joins its
 * per-user room, so this receives updates for all of the user's orders without
 * subscribing to each one — which means the orders list stays live too, not just
 * whichever order is open.
 *
 * Updates are written straight into the cache rather than triggering a refetch:
 * the push already carries the full order, so a refetch would be a redundant
 * round trip that also makes the UI flicker through a loading state.
 */
export function useOrderStream(): { status: StreamStatus } {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [status, setStatus] = useState<StreamStatus>('connecting');

  useEffect(() => {
    if (!accessToken) {
      setStatus('unauthenticated');
      return;
    }

    const socket = getSocket();
    if (!socket) {
      setStatus('unauthenticated');
      return;
    }

    function applyOrder(order: Order): void {
      queryClient.setQueryData(orderKeys.detail(order.id), order);

      // Patch the order inside every cached list, so a status badge on the list
      // page updates at the same moment as the detail page.
      queryClient.setQueriesData<{ items: Order[]; pagination: unknown }>(
        { queryKey: ['orders', 'list'] },
        (existing) => {
          if (!existing?.items) return existing;
          const index = existing.items.findIndex((candidate) => candidate.id === order.id);
          if (index === -1) return existing;

          const items = [...existing.items];
          items[index] = order;
          return { ...existing, items };
        },
      );

      // Counts derived from status can't be patched reliably, so let them refetch.
      void queryClient.invalidateQueries({ queryKey: ['orders', 'stats'] });
    }

    const onConnect = () => setStatus('live');
    const onDisconnect = () => setStatus('offline');
    const onConnectError = () => setStatus('offline');
    const onUpdated = (payload: OrderUpdatedPayload) => applyOrder(payload.order);
    const onSubscribed = (payload: OrderSubscribedPayload) => applyOrder(payload.order);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on(SOCKET_EVENTS.ORDER_UPDATED, onUpdated);
    socket.on(SOCKET_EVENTS.SUBSCRIBED, onSubscribed);

    // The socket may already be connected from a previous mount.
    setStatus(socket.connected ? 'live' : 'connecting');

    return () => {
      // Remove only this hook's listeners. Calling removeAllListeners() would
      // also unhook whatever else is sharing the connection.
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off(SOCKET_EVENTS.ORDER_UPDATED, onUpdated);
      socket.off(SOCKET_EVENTS.SUBSCRIBED, onSubscribed);
    };
  }, [accessToken, queryClient]);

  return { status };
}

/**
 * Subscribes to one order's room for the lifetime of a component.
 *
 * The per-user room already covers the user's own orders; this exists so an admin
 * can watch a specific customer's order, and so the server can reply with the
 * current state immediately on subscribe (closing the gap between page load and
 * the first push).
 */
export function useOrderSubscription(orderId: string | undefined): void {
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!orderId || !accessToken) return;

    const socket = getSocket();
    if (!socket) return;

    const subscribe = () => socket.emit(SOCKET_EVENTS.SUBSCRIBE_ORDER, { orderId });

    // Subscribe now if already connected, and again after any reconnect — room
    // membership does not survive a dropped connection.
    if (socket.connected) subscribe();
    socket.on('connect', subscribe);

    return () => {
      socket.off('connect', subscribe);
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.UNSUBSCRIBE_ORDER, { orderId });
      }
    };
  }, [orderId, accessToken]);
}
