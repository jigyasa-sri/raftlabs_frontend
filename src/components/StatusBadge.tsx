import { cn } from '@/lib/utils';
import { STATUS_PRESENTATION } from '@/lib/orderStatus';
import type { OrderStatus } from '@/types/api';

interface StatusBadgeProps {
  status: OrderStatus;
  /** Server-provided copy. Falls back to the code if an unknown status appears. */
  label?: string;
  /** Adds a pulsing dot for orders still in flight. */
  live?: boolean;
  className?: string;
}

export function StatusBadge({ status, label, live = false, className }: StatusBadgeProps) {
  const presentation = STATUS_PRESENTATION[status];
  const Icon = presentation.icon;

  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        presentation.badge,
        className,
      )}
    >
      {live ? (
        <span className={cn('size-1.5 animate-pulse-soft rounded-full', presentation.accent)} />
      ) : (
        <Icon className="size-3.5" aria-hidden="true" />
      )}
      {label ?? status}
    </span>
  );
}
