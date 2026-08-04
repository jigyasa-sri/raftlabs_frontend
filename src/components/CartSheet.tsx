import { useNavigate } from 'react-router-dom';
import { ShoppingBag, ShoppingCart, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { EmptyState } from '@/components/EmptyState';
import { ItemImage } from '@/components/ItemImage';
import { QuantityStepper } from '@/components/QuantityStepper';
import { FALLBACK_PRICING, usePricingRules } from '@/hooks/useMenu';
import { formatMoney } from '@/lib/format';
import {
  calculateTotals,
  selectItemCount,
  selectSubtotal,
  useCartStore,
} from '@/stores/cartStore';

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional custom trigger; the navbar supplies its own button. */
  children?: React.ReactNode;
}

export function CartSheet({ open, onOpenChange, children }: CartSheetProps) {
  const navigate = useNavigate();
  const lines = useCartStore((state) => state.lines);
  const itemCount = useCartStore(selectItemCount);
  const subtotal = useCartStore(selectSubtotal);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const clear = useCartStore((state) => state.clear);

  const { data: pricing } = usePricingRules();
  const rules = pricing ?? FALLBACK_PRICING;
  const totals = calculateTotals(subtotal, rules);

  function goToCheckout() {
    onOpenChange(false);
    void navigate('/checkout');
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {children && <SheetTrigger asChild>{children}</SheetTrigger>}

      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="size-4" aria-hidden="true" />
            Your cart
          </SheetTitle>
          <SheetDescription>
            {itemCount === 0
              ? 'Nothing here yet.'
              : `${itemCount} item${itemCount === 1 ? '' : 's'} ready to go.`}
          </SheetDescription>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 items-center p-5">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Add something from the menu and it will show up here."
              className="w-full border-0"
              action={
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Browse the menu
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* min-h-0 lets this pane scroll inside the flex column instead of
                pushing the footer off-screen. */}
            <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
              {lines.map((line) => (
                <li key={line.menuItemId} className="flex items-center gap-3 p-4">
                  <ItemImage
                    src={line.imageUrl}
                    alt={line.name}
                    className="size-14 shrink-0 rounded-lg"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{line.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {formatMoney(line.price, rules.currency)} each
                    </p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">
                      {formatMoney(line.price * line.quantity, rules.currency)}
                    </p>
                  </div>

                  <QuantityStepper
                    quantity={line.quantity}
                    onIncrement={() => increment(line.menuItemId)}
                    onDecrement={() => decrement(line.menuItemId)}
                    showRemoveAtOne
                    size="sm"
                    itemName={line.name}
                  />
                </li>
              ))}
            </ul>

            <SheetFooter>
              {totals.freeDeliveryShortfall > 0 && (
                <p className="text-muted-foreground bg-muted/60 flex items-center gap-2 rounded-lg px-3 py-2 text-xs">
                  <Truck className="size-3.5 shrink-0" aria-hidden="true" />
                  Add {formatMoney(totals.freeDeliveryShortfall, rules.currency)} more for free
                  delivery.
                </p>
              )}

              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="tabular-nums">{formatMoney(totals.subtotal, rules.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Delivery</dt>
                  <dd className="tabular-nums">
                    {totals.deliveryFee === 0 ? (
                      <span className="text-success font-medium">Free</span>
                    ) : (
                      formatMoney(totals.deliveryFee, rules.currency)
                    )}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    Tax ({Math.round(rules.taxRate * 100)}%)
                  </dt>
                  <dd className="tabular-nums">{formatMoney(totals.taxAmount, rules.currency)}</dd>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatMoney(totals.total, rules.currency)}</dd>
                </div>
              </dl>

              <Button size="lg" className="w-full" onClick={goToCheckout}>
                Go to checkout
              </Button>
              <Button variant="ghost" size="sm" onClick={clear} className="text-muted-foreground">
                Clear cart
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
