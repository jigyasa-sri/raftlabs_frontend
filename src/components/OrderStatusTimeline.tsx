import { CircleSlash } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { PROGRESS_STATUSES, STATUS_PRESENTATION, progressIndex } from '@/lib/orderStatus';
import { cn } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types/api';

interface OrderStatusTimelineProps {
  order: Order;
}

/**
 * Vertical progress tracker.
 *
 * Renders the fixed happy path (so a customer can see what is coming, not only
 * what has happened) and overlays the actual timestamps from
 * `order.timeline`, which the database's audit trigger wrote.
 *
 * A cancelled order gets its own terminal presentation instead of a half-finished
 * track, which would misleadingly imply it is still progressing.
 */
export function OrderStatusTimeline({ order }: OrderStatusTimelineProps) {
  if (order.status === 'CANCELLED') {
    return <CancelledTimeline order={order} />;
  }

  const currentIndex = progressIndex(order.status);

  // Timestamp per status, from the audit trail.
  const reachedAt = new Map<OrderStatus, string>(
    order.timeline.map((event) => [event.toStatus, event.createdAt]),
  );

  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {PROGRESS_STATUSES.map((status, index) => {
        const presentation = STATUS_PRESENTATION[status];
        const Icon = presentation.icon;
        const isDone = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isFuture = index > currentIndex;
        const isLast = index === PROGRESS_STATUSES.length - 1;
        const timestamp = reachedAt.get(status);

        return (
          <li key={status} className="flex gap-4">
            {/* Marker column: dot plus the connector to the next step. */}
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors',
                  isDone && 'border-transparent text-white',
                  isDone && presentation.accent,
                  isCurrent && 'border-transparent text-white',
                  isCurrent && presentation.accent,
                  isFuture && 'border-border text-muted-foreground bg-background',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>

              {!isLast && (
                <span
                  className={cn(
                    'w-0.5 flex-1 transition-colors',
                    isDone ? presentation.accent : 'bg-border',
                  )}
                  style={{ minHeight: '2.25rem' }}
                />
              )}
            </div>

            <div className={cn('flex-1 pb-6', isLast && 'pb-0')}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p
                  className={cn(
                    'text-sm font-medium',
                    isFuture && 'text-muted-foreground font-normal',
                  )}
                >
                  {statusLabelFor(status, order)}
                </p>
                {timestamp && (
                  <time
                    dateTime={timestamp}
                    className="text-muted-foreground text-xs tabular-nums"
                  >
                    {formatTime(timestamp)}
                  </time>
                )}
              </div>

              <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                {presentation.hint}
              </p>

              {/* Only the current step gets a live marker, so the eye lands on
                  where the order actually is. */}
              {isCurrent && !order.isTerminal && (
                <span className="text-primary mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className={cn('size-1.5 animate-pulse-soft rounded-full', presentation.accent)}
                  />
                  In progress
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function CancelledTimeline({ order }: { order: Order }) {
  const cancelEvent = order.timeline.find((event) => event.toStatus === 'CANCELLED');

  return (
    <div className="border-status-cancelled/30 bg-status-cancelled/5 flex items-start gap-4 rounded-xl border p-4">
      <span className="bg-status-cancelled grid size-9 shrink-0 place-items-center rounded-full text-white">
        <CircleSlash className="size-4" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="text-sm font-medium">Order cancelled</p>
          {order.cancelledAt && (
            <time dateTime={order.cancelledAt} className="text-muted-foreground text-xs">
              {formatTime(order.cancelledAt)}
            </time>
          )}
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {order.cancellationReason ?? cancelEvent?.note ?? 'This order will not be delivered.'}
        </p>
      </div>
    </div>
  );
}

/**
 * Uses the server's label for the order's *current* status, and the static
 * catalogue copy for the rest — so the one label the user is looking at always
 * comes from the API rather than being duplicated here.
 */
function statusLabelFor(status: OrderStatus, order: Order): string {
  if (status === order.status) return order.statusLabel;

  return {
    RECEIVED: 'Order Received',
    PREPARING: 'Preparing',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
  }[status];
}
