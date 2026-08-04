import { Link } from 'react-router-dom';
import { ChevronRight, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { formatMoney, formatRelative } from '@/lib/format';
import { progressPercent } from '@/lib/orderStatus';
import { STATUS_PRESENTATION } from '@/lib/orderStatus';
import { cn } from '@/lib/utils';
import type { Order } from '@/types/api';

interface OrderCardProps {
  order: Order;
}

export function OrderCard({ order }: OrderCardProps) {
  const percent = progressPercent(order.status);
  const presentation = STATUS_PRESENTATION[order.status];

  return (
    <Card className="hover:border-primary/40 group overflow-hidden transition-colors">
      <Link
        to={`/orders/${order.id}`}
        className="flex flex-col gap-3 p-4"
        aria-label={`Order ${order.orderNumber}, ${order.statusLabel}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {formatRelative(order.placedAt)} · {order.itemCount} item
              {order.itemCount === 1 ? '' : 's'}
            </p>
          </div>
          <StatusBadge
            status={order.status}
            label={order.statusLabel}
            live={!order.isTerminal}
          />
        </div>

        {/* One line of the actual food, so a list of orders is scannable. */}
        <p className="text-muted-foreground truncate text-xs">
          {order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}
        </p>

        {!order.isTerminal && (
          <div
            className="bg-secondary h-1 overflow-hidden rounded-full"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Delivery progress"
          >
            <div
              className={cn('h-full rounded-full transition-all duration-500', presentation.accent)}
              style={{ width: `${Math.max(percent, 8)}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-sm font-semibold tabular-nums">
            {formatMoney(order.totalAmount, order.currency)}
          </span>
          <span className="text-muted-foreground group-hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors">
            {order.isTerminal ? (
              'View details'
            ) : (
              <>
                <Clock className="size-3.5" aria-hidden="true" />
                Track order
              </>
            )}
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </Card>
  );
}
