import { Clock, Leaf, Plus, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ItemImage } from '@/components/ItemImage';
import { QuantityStepper } from '@/components/QuantityStepper';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCartStore } from '@/stores/cartStore';
import type { MenuItem } from '@/types/api';

interface MenuItemCardProps {
  item: MenuItem;
  currency?: string;
  /** Above-the-fold cards load their image eagerly. */
  eager?: boolean;
}

export function MenuItemCard({ item, currency = 'INR', eager = false }: MenuItemCardProps) {
  // Subscribing to just this item's quantity means adding a different item does
  // not re-render every card in the grid.
  const quantity = useCartStore(
    (state) => state.lines.find((line) => line.menuItemId === item.id)?.quantity ?? 0,
  );
  const addItem = useCartStore((state) => state.addItem);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);

  const inCart = quantity > 0;

  return (
    <Card
      className={cn(
        'group relative overflow-hidden transition-all duration-200',
        'hover:border-primary/40 hover:shadow-lg',
        inCart && 'border-primary/50 ring-primary/20 ring-1',
        !item.isAvailable && 'opacity-70',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <ItemImage
          src={item.imageUrl}
          alt={item.name}
          eager={eager}
          className="size-full transition-transform duration-300 group-hover:scale-105"
        />

        {/* Scrim so the badges stay legible over a bright photo. */}
        <div className="from-black/45 pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {item.isVegetarian && (
            <Badge className="bg-success/90 text-success-foreground border-transparent backdrop-blur">
              <Leaf className="size-3" aria-hidden="true" />
              Veg
            </Badge>
          )}
          {item.tags.includes('bestseller') && (
            <Badge className="bg-primary/90 border-transparent backdrop-blur">Bestseller</Badge>
          )}
        </div>

        {item.rating !== null && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
            <Star className="size-3 fill-current text-amber-300" aria-hidden="true" />
            {item.rating.toFixed(1)}
          </span>
        )}

        {!item.isAvailable && (
          <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-[1px]">
            <Badge variant="secondary" className="text-sm">
              Sold out
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-snug">{item.name}</h3>
          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {formatMoney(item.price, currency)}
          </span>
        </div>

        {/* Clamped to keep every card in a row the same height. */}
        <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
          {item.description}
        </p>

        <div className="text-muted-foreground mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-xs">
            <Clock className="size-3.5" aria-hidden="true" />
            {item.prepMinutes} min
          </span>

          {inCart ? (
            <QuantityStepper
              quantity={quantity}
              onIncrement={() => increment(item.id)}
              onDecrement={() => decrement(item.id)}
              showRemoveAtOne
              size="sm"
              itemName={item.name}
            />
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!item.isAvailable}
              onClick={() => addItem(item)}
              className="rounded-full"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {item.isAvailable ? 'Add' : 'Unavailable'}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
