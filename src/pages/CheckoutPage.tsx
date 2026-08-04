import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Clock, Lock, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/EmptyState';
import { ItemImage } from '@/components/ItemImage';
import { QuantityStepper } from '@/components/QuantityStepper';
import { FALLBACK_PRICING, usePricingRules } from '@/hooks/useMenu';
import { usePlaceOrder } from '@/hooks/useOrders';
import { ApiError } from '@/lib/apiClient';
import { formatMoney } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import {
  calculateTotals,
  selectItemCount,
  selectPrepMinutes,
  selectSubtotal,
  useCartStore,
} from '@/stores/cartStore';

/**
 * Mirrors the server's placeOrderSchema.
 *
 * Duplicating the rules buys instant feedback without a round trip. The server
 * remains the authority — anything that slips past this is rejected there, and
 * `ApiError.fieldIssues` maps those failures back onto the same inputs.
 */
const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter the recipient’s name')
    .max(120, 'That name is too long'),
  customerPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 -]{6,19}$/, 'Enter a valid phone number, e.g. +91 98765 43210'),
  deliveryAddress: z
    .string()
    .trim()
    .min(10, 'Please give a full address so the rider can find you')
    .max(500, 'That address is too long'),
  deliveryNotes: z.string().trim().max(300, 'Please keep notes under 300 characters').optional(),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

export function CheckoutPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const lines = useCartStore((state) => state.lines);
  const itemCount = useCartStore(selectItemCount);
  const subtotal = useCartStore(selectSubtotal);
  const prepMinutes = useCartStore(selectPrepMinutes);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);

  const { data: pricing } = usePricingRules();
  const rules = pricing ?? FALLBACK_PRICING;
  const totals = calculateTotals(subtotal, rules);

  const placeOrder = usePlaceOrder();

  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    // Pre-filling from the profile removes typing for the common case while
    // leaving every field editable (people order to other addresses).
    defaultValues: {
      customerName: user?.fullName ?? '',
      customerPhone: user?.phone ?? '',
      deliveryAddress: '',
      deliveryNotes: '',
    },
    mode: 'onBlur',
  });

  // The profile can arrive after first render (a page refresh rehydrates the
  // store, then /auth/me confirms it), so backfill any field the user has not
  // touched yet rather than overwriting their typing.
  useEffect(() => {
    if (!user) return;
    if (!form.getFieldState('customerName').isDirty && !form.getValues('customerName')) {
      form.setValue('customerName', user.fullName);
    }
    if (!form.getFieldState('customerPhone').isDirty && !form.getValues('customerPhone')) {
      form.setValue('customerPhone', user.phone ?? '');
    }
  }, [user, form]);

  async function onSubmit(values: CheckoutForm) {
    try {
      const order = await placeOrder.mutateAsync({
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        deliveryAddress: values.deliveryAddress,
        ...(values.deliveryNotes ? { deliveryNotes: values.deliveryNotes } : {}),
        // Only ids and quantities. Prices are the server's business.
        items: lines.map((line) => ({ menuItemId: line.menuItemId, quantity: line.quantity })),
      });

      toast.success(`Order ${order.orderNumber} placed`, {
        description: 'Tracking has started — you will see status updates live.',
      });

      void navigate(`/orders/${order.id}`, { replace: true });
    } catch (error) {
      if (!(error instanceof ApiError)) {
        toast.error('Could not place the order. Please try again.');
        return;
      }

      // Field-level failures land on the inputs …
      const issues = error.fieldIssues;
      let matchedAField = false;

      for (const [field, message] of Object.entries(issues)) {
        if (field in checkoutSchema.shape) {
          form.setError(field as keyof CheckoutForm, { type: 'server', message });
          matchedAField = true;
        }
      }

      // … and anything else (a sold-out item, a rate limit) is a toast, because
      // there is no input to attach it to.
      if (!matchedAField) {
        toast.error(error.message, {
          description: error.status === 409 ? 'Please adjust your cart and try again.' : undefined,
        });
      }
    }
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="There is nothing to check out"
          description="Your cart is empty. Add a dish from the menu to get started."
          action={
            <Button asChild>
              <Link to="/menu">Browse the menu</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/menu">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to menu
        </Link>
      </Button>

      <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        {itemCount} item{itemCount === 1 ? '' : 's'} · {formatMoney(totals.total, rules.currency)}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* ------------------------------------------------------ details form */}
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Delivery details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field
                id="customerName"
                label="Recipient name"
                error={form.formState.errors.customerName?.message}
              >
                <Input
                  id="customerName"
                  autoComplete="name"
                  placeholder="Ada Lovelace"
                  aria-invalid={Boolean(form.formState.errors.customerName)}
                  {...form.register('customerName')}
                />
              </Field>

              <Field
                id="customerPhone"
                label="Phone number"
                hint="The rider will call this number if they cannot find you."
                error={form.formState.errors.customerPhone?.message}
              >
                <Input
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  aria-invalid={Boolean(form.formState.errors.customerPhone)}
                  {...form.register('customerPhone')}
                />
              </Field>

              <Field
                id="deliveryAddress"
                label="Delivery address"
                error={form.formState.errors.deliveryAddress?.message}
              >
                <Textarea
                  id="deliveryAddress"
                  autoComplete="street-address"
                  placeholder="Flat 4, 221B Baker Street, Marylebone, London NW1 6XE"
                  aria-invalid={Boolean(form.formState.errors.deliveryAddress)}
                  {...form.register('deliveryAddress')}
                />
              </Field>

              <Field
                id="deliveryNotes"
                label="Notes for the rider"
                hint="Optional — gate codes, landmarks, “leave at the door”."
                error={form.formState.errors.deliveryNotes?.message}
              >
                <Textarea
                  id="deliveryNotes"
                  placeholder="Ring the bell twice. Second floor, blue door."
                  aria-invalid={Boolean(form.formState.errors.deliveryNotes)}
                  {...form.register('deliveryNotes')}
                />
              </Field>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
              <Lock className="size-3.5" aria-hidden="true" />
              Prices are confirmed on the server when the order is placed.
            </p>

            <Button
              type="submit"
              size="lg"
              loading={placeOrder.isPending}
              className="w-full sm:w-auto"
            >
              {placeOrder.isPending
                ? 'Placing order…'
                : `Place order · ${formatMoney(totals.total, rules.currency)}`}
            </Button>
          </div>
        </form>

        {/* --------------------------------------------------------- order summary */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Order summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-3">
                {lines.map((line) => (
                  <li key={line.menuItemId} className="flex items-center gap-3">
                    <ItemImage
                      src={line.imageUrl}
                      alt={line.name}
                      className="size-11 shrink-0 rounded-md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{line.name}</p>
                      <p className="text-muted-foreground text-xs tabular-nums">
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

              <Separator />

              <dl className="space-y-1.5 text-sm">
                <Row label="Subtotal" value={formatMoney(totals.subtotal, rules.currency)} />
                <Row
                  label="Delivery"
                  value={
                    totals.deliveryFee === 0 ? (
                      <span className="text-success font-medium">Free</span>
                    ) : (
                      formatMoney(totals.deliveryFee, rules.currency)
                    )
                  }
                />
                <Row
                  label={`Tax (${Math.round(rules.taxRate * 100)}%)`}
                  value={formatMoney(totals.taxAmount, rules.currency)}
                />
                <Separator className="my-2" />
                <div className="flex items-baseline justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatMoney(totals.total, rules.currency)}</dd>
                </div>
              </dl>

              {prepMinutes > 0 && (
                <p className="text-muted-foreground bg-muted/60 flex items-center gap-2 rounded-lg px-3 py-2 text-xs">
                  <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                  Estimated {prepMinutes} min in the kitchen, then out for delivery.
                </p>
              )}
            </CardContent>
          </Card>

          {placeOrder.isError && placeOrder.error instanceof ApiError && (
            <div className="border-destructive/40 bg-destructive/5 text-destructive flex gap-2 rounded-lg border p-3 text-sm">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>{placeOrder.error.message}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {/* role="alert" so a screen reader announces the failure immediately
          rather than only on the next focus. */}
      {error ? (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : (
        hint && <p className="text-muted-foreground text-xs">{hint}</p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
