import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  Radio,
  Receipt,
  StickyNote,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ItemImage } from '@/components/ItemImage';
import { OrderStatusTimeline } from '@/components/OrderStatusTimeline';
import { StatusBadge } from '@/components/StatusBadge';
import { useAdvanceOrder, useCancelOrder, useOrder } from '@/hooks/useOrders';
import { useOrderSubscription } from '@/hooks/useOrderStream';
import { ApiError } from '@/lib/apiClient';
import { formatDateTime, formatDuration, formatMoney, secondsUntil } from '@/lib/format';
import { isCancellable } from '@/lib/orderStatus';
import { selectIsAdmin, useAuthStore } from '@/stores/authStore';

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, isPending, isError, error } = useOrder(orderId);
  const isAdmin = useAuthStore(selectIsAdmin);

  const cancelOrder = useCancelOrder();
  const advanceOrder = useAdvanceOrder();

  // Joins this order's socket room. The server replies with the current state,
  // then pushes every subsequent change.
  useOrderSubscription(orderId);

  if (isPending) return <TrackingSkeleton />;

  if (isError) {
    const apiError = error instanceof ApiError ? error : null;

    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-lg font-semibold">
          {apiError?.status === 403
            ? 'This order belongs to someone else'
            : apiError?.status === 404
              ? 'Order not found'
              : 'Could not load this order'}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          {apiError?.message ?? 'Something went wrong.'}
        </p>
        <Button asChild className="mt-5">
          <Link to="/orders">Back to your orders</Link>
        </Button>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/orders">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Your orders
        </Link>
      </Button>

      {/* ------------------------------------------------------------- header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-semibold tracking-tight">{order.orderNumber}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Placed {formatDateTime(order.placedAt)}
          </p>
        </div>
        <StatusBadge
          status={order.status}
          label={order.statusLabel}
          live={!order.isTerminal}
          className="px-3 py-1.5 text-sm"
        />
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-[1fr_18rem]">
        {/* ----------------------------------------------------------- progress */}
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Progress</CardTitle>
              {!order.isTerminal && <NextStepCountdown order={order} />}
            </CardHeader>
            <CardContent>
              {/* aria-live so a screen-reader user hears a status change without
                  having to re-read the page. */}
              <div aria-live="polite">
                <OrderStatusTimeline order={order} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <ItemImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="size-11 shrink-0 rounded-md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="text-muted-foreground text-xs tabular-nums">
                        {item.quantity} × {formatMoney(item.unitPrice, order.currency)}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums">
                      {formatMoney(item.lineTotal, order.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <Separator />

              <dl className="space-y-1.5 text-sm">
                <SummaryRow
                  label="Subtotal"
                  value={formatMoney(order.subtotal, order.currency)}
                />
                <SummaryRow
                  label="Delivery"
                  value={
                    order.deliveryFee === 0 ? (
                      <span className="text-success font-medium">Free</span>
                    ) : (
                      formatMoney(order.deliveryFee, order.currency)
                    )
                  }
                />
                <SummaryRow label="Tax" value={formatMoney(order.taxAmount, order.currency)} />
                <Separator className="my-2" />
                <div className="flex items-baseline justify-between text-base font-semibold">
                  <dt>Total paid</dt>
                  <dd className="tabular-nums">
                    {formatMoney(order.totalAmount, order.currency)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        {/* -------------------------------------------------------------- aside */}
        <aside className="space-y-5 md:sticky md:top-20 md:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Delivering to</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <DetailRow icon={Receipt} label={order.customerName} />
              <DetailRow icon={Phone} label={order.customerPhone} />
              <DetailRow icon={MapPin} label={order.deliveryAddress} multiline />
              {order.deliveryNotes && (
                <DetailRow icon={StickyNote} label={order.deliveryNotes} multiline />
              )}
              {order.estimatedReadyAt && !order.isTerminal && (
                <DetailRow
                  icon={Clock}
                  label={`Kitchen ready around ${formatDateTime(order.estimatedReadyAt)}`}
                />
              )}
            </CardContent>
          </Card>

          {isCancellable(order.status) && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full">
                  Cancel this order
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cancel {order.orderNumber}?</DialogTitle>
                  <DialogDescription>
                    This cannot be undone. Orders can only be cancelled before the rider leaves the
                    restaurant.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Keep my order</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    loading={cancelOrder.isPending}
                    onClick={() =>
                      cancelOrder.mutate({ id: order.id, reason: 'Cancelled by customer' })
                    }
                  >
                    Yes, cancel it
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {/* Admin affordance: makes the state machine demonstrable without
              waiting on the simulator's timer. */}
          {isAdmin && !order.isTerminal && (
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Radio className="size-4" aria-hidden="true" />
                  Kitchen controls
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  loading={advanceOrder.isPending}
                  onClick={() => advanceOrder.mutate(order.id)}
                >
                  Change to {order.nextStatus?.replaceAll('_', ' ').toLowerCase()}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

/**
 * Live countdown to the next simulated status change.
 *
 * Ticks locally once a second so the number moves, but the *authority* is the
 * socket push — when the countdown reaches zero the server has already sent the
 * new status, so there is no polling and no risk of the two disagreeing.
 */
function NextStepCountdown({ order }: { order: { nextTransitionAt: string | null } }) {
  const [seconds, setSeconds] = useState(() => secondsUntil(order.nextTransitionAt));

  useEffect(() => {
    setSeconds(secondsUntil(order.nextTransitionAt));
    if (!order.nextTransitionAt) return;

    const timer = setInterval(() => {
      setSeconds(secondsUntil(order.nextTransitionAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [order.nextTransitionAt]);

  if (!order.nextTransitionAt) return null;

  return (
    <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs tabular-nums">
      <span className="bg-primary size-1.5 animate-pulse-soft rounded-full" />
      Next update in {formatDuration(seconds)}
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  multiline = false,
}: {
  icon: typeof Clock;
  label: string;
  multiline?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className={multiline ? 'leading-relaxed' : 'truncate'}>{label}</span>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function TrackingSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-5 md:grid-cols-[1fr_18rem]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="space-y-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex gap-4">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card className="p-5">
          <div className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </Card>
      </div>
    </div>
  );
}
