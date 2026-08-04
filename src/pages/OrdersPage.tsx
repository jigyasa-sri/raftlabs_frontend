import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageSearch, Utensils } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/EmptyState';
import { OrderCard } from '@/components/OrderCard';
import { useOrders, useOrderStats } from '@/hooks/useOrders';
import { ApiError } from '@/lib/apiClient';
import { formatMoney } from '@/lib/format';
import { selectIsAdmin, useAuthStore } from '@/stores/authStore';
import { ORDER_STATUSES, type OrderStatus } from '@/types/api';

const STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: 'Order Received',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export function OrdersPage() {
  const isAdmin = useAuthStore(selectIsAdmin);
  const [status, setStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');

  const {
    data: orders,
    isPending,
    isError,
    error,
    refetch,
  } = useOrders({
    ...(status === 'ALL' ? {} : { status }),
    scope,
  });

  const { data: stats } = useOrderStats(scope);

  const items = orders?.items ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {scope === 'all' ? 'All orders' : 'Your orders'}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Status updates arrive live — no need to refresh.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Admins get a scope switch; customers never see one because their
              scope is fixed server-side anyway. */}
          {isAdmin && (
            <Select value={scope} onValueChange={(value) => setScope(value as 'mine' | 'all')}>
              <SelectTrigger className="w-36" aria-label="Filter by owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mine">My orders</SelectItem>
                <SelectItem value="all">Every order</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Select
            value={status}
            onValueChange={(value) => setStatus(value as OrderStatus | 'ALL')}
          >
            <SelectTrigger className="w-44" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {ORDER_STATUSES.map((code) => (
                <SelectItem key={code} value={code}>
                  {STATUS_LABELS[code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {stats && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Total orders" value={String(stats.totalOrders)} />
          <StatTile label="In progress" value={String(stats.activeOrders)} accent />
          <StatTile label="Delivered" value={String(stats.delivered)} />
          <StatTile label="Lifetime spend" value={formatMoney(stats.lifetimeSpend)} />
        </div>
      )}

      <div className="mt-6 space-y-3">
        {isPending &&
          Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-6 w-28 rounded-full" />
              </div>
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-1 w-full" />
            </Card>
          ))}

        {isError && (
          <Card className="border-destructive/40 p-6 text-center">
            <p className="font-medium">Could not load your orders</p>
            <p className="text-muted-foreground mt-1 text-sm">
              {error instanceof ApiError ? error.message : 'Something went wrong.'}
            </p>
            <Button className="mx-auto mt-4 w-fit" onClick={() => void refetch()}>
              Try again
            </Button>
          </Card>
        )}

        {!isPending && !isError && items.length === 0 && (
          <EmptyState
            icon={status === 'ALL' ? Utensils : PackageSearch}
            title={status === 'ALL' ? 'No orders yet' : `No ${STATUS_LABELS[status].toLowerCase()} orders`}
            description={
              status === 'ALL'
                ? 'Once you place an order it will appear here, with live status updates.'
                : 'Try a different status filter.'
            }
            action={
              status === 'ALL' ? (
                <Button asChild>
                  <Link to="/menu">Browse the menu</Link>
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setStatus('ALL')}>
                  Show all statuses
                </Button>
              )
            }
          />
        )}

        {items.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card className="p-4">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold tabular-nums ${accent ? 'text-primary' : ''}`}
      >
        {value}
      </p>
    </Card>
  );
}
