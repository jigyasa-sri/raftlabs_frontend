import { CheckCircle2, ChefHat, CircleSlash, Receipt, Truck, type LucideIcon } from 'lucide-react';
import type { OrderStatus } from '@/types/api';

/**
 * Presentation metadata for each status.
 *
 * Labels come from the API (`order.statusLabel`) so copy lives in one place, but
 * the icon and colour classes are purely visual and belong to the client.
 * Keeping this a `Record` keyed by OrderStatus means adding a status to the enum
 * is a compile error here rather than a silently unstyled badge.
 */
interface StatusPresentation {
  icon: LucideIcon;
  /** Badge classes. */
  badge: string;
  /** Filled dot / progress-bar classes. */
  accent: string;
  /** Short copy shown under the timeline step. */
  hint: string;
}

export const STATUS_PRESENTATION: Record<OrderStatus, StatusPresentation> = {
  RECEIVED: {
    icon: Receipt,
    badge: 'bg-status-received/15 text-status-received border-status-received/30',
    accent: 'bg-status-received',
    hint: 'The restaurant is confirming your order.',
  },
  PREPARING: {
    icon: ChefHat,
    badge: 'bg-status-preparing/15 text-status-preparing border-status-preparing/30',
    accent: 'bg-status-preparing',
    hint: 'Your food is being cooked right now.',
  },
  OUT_FOR_DELIVERY: {
    icon: Truck,
    badge:
      'bg-status-out-for-delivery/15 text-status-out-for-delivery border-status-out-for-delivery/30',
    accent: 'bg-status-out-for-delivery',
    hint: 'Your rider is on the way.',
  },
  DELIVERED: {
    icon: CheckCircle2,
    badge: 'bg-status-delivered/15 text-status-delivered border-status-delivered/30',
    accent: 'bg-status-delivered',
    hint: 'Delivered. Enjoy your meal!',
  },
  CANCELLED: {
    icon: CircleSlash,
    badge: 'bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30',
    accent: 'bg-status-cancelled',
    hint: 'This order was cancelled.',
  },
};

/** The happy path, for rendering a progress track. CANCELLED is not a step. */
export const PROGRESS_STATUSES: OrderStatus[] = [
  'RECEIVED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export function progressIndex(status: OrderStatus): number {
  return PROGRESS_STATUSES.indexOf(status);
}

/** 0–100 for the tracking page's progress bar. */
export function progressPercent(status: OrderStatus): number {
  if (status === 'CANCELLED') return 0;
  const index = progressIndex(status);
  if (index < 0) return 0;
  return Math.round((index / (PROGRESS_STATUSES.length - 1)) * 100);
}

export function isCancellable(status: OrderStatus): boolean {
  // Mirrors fn_can_transition in SQL. The server is authoritative; this only
  // decides whether to show the button.
  return status === 'RECEIVED' || status === 'PREPARING';
}
