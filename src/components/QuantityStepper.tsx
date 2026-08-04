import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MAX_QUANTITY_PER_ITEM } from '@/stores/cartStore';

interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  /** Shows a bin icon instead of a minus when quantity is 1. */
  showRemoveAtOne?: boolean;
  size?: 'sm' | 'default';
  itemName?: string;
  className?: string;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  showRemoveAtOne = false,
  size = 'default',
  itemName,
  className,
}: QuantityStepperProps) {
  const atMax = quantity >= MAX_QUANTITY_PER_ITEM;
  const willRemove = showRemoveAtOne && quantity === 1;
  const buttonSize = size === 'sm' ? 'size-7' : 'size-8';
  const suffix = itemName ? ` ${itemName}` : '';

  return (
    <div
      className={cn('bg-secondary/70 flex items-center gap-1 rounded-full p-0.5', className)}
      // The count is the important part; announcing the whole widget on every
      // click would be noisy, so only the live number is announced.
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onDecrement}
        className={cn(buttonSize, 'rounded-full', willRemove && 'hover:text-destructive')}
        aria-label={willRemove ? `Remove${suffix} from cart` : `Decrease quantity of${suffix}`}
      >
        {willRemove ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
      </Button>

      <span
        className={cn(
          'text-center font-medium tabular-nums',
          size === 'sm' ? 'w-5 text-xs' : 'w-6 text-sm',
        )}
        aria-live="polite"
        aria-atomic="true"
      >
        {quantity}
      </span>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onIncrement}
        disabled={atMax}
        className={cn(buttonSize, 'rounded-full')}
        aria-label={
          atMax ? `Maximum quantity reached for${suffix}` : `Increase quantity of${suffix}`
        }
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}
