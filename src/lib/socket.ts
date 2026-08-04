import { io, type Socket } from 'socket.io-client';
import { config } from './config';
import { getAuthSnapshot } from '@/stores/authStore';
import type { Order } from '@/types/api';

/** Mirrors raftlabs_backend/src/realtime/events.ts. */
export const SOCKET_EVENTS = {
  SUBSCRIBE_ORDER: 'order:subscribe',
  UNSUBSCRIBE_ORDER: 'order:unsubscribe',
  ORDER_UPDATED: 'order:updated',
  SUBSCRIBED: 'order:subscribed',
  ERROR: 'realtime:error',
} as const;

export interface OrderUpdatedPayload {
  order: Order;
  at: string;
}

export interface OrderSubscribedPayload {
  orderId: string;
  order: Order;
}

/**
 * One shared socket for the whole app.
 *
 * A socket per component would open a connection per mounted view and duplicate
 * every broadcast. Instead this module owns a single connection; components join
 * and leave *rooms* through it, which is what Socket.IO rooms are for.
 */
let socket: Socket | null = null;

export function getSocket(): Socket | null {
  const { accessToken } = getAuthSnapshot();

  // Realtime requires auth (the server rejects an anonymous handshake), so there
  // is nothing to connect to while signed out.
  if (!accessToken) {
    disconnectSocket();
    return null;
  }

  if (socket) {
    // The token may have been refreshed since the socket was created. Update the
    // handshake payload so a reconnect authenticates with the current token
    // rather than the expired one it was born with.
    socket.auth = { token: accessToken };
    if (!socket.connected && !socket.active) socket.connect();
    return socket;
  }

  socket = io(config.socketUrl ?? '/', {
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    // Reconnect with backoff. Without a cap, a long outage would eventually
    // retry once an hour; without a max attempt count the client keeps trying,
    // which is what we want for a delivery tracker left open on a phone.
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5_000,
    timeout: 10_000,
    // Connect explicitly, after listeners are attached by the caller.
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

/** Used by tests to reset module state between cases. */
export function __resetSocketForTests(): void {
  socket = null;
}
