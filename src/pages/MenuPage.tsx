import { useEffect, useMemo, useState } from 'react';
import { Search, ShoppingCart, UtensilsCrossed, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CartSheet } from '@/components/CartSheet';
import { EmptyState } from '@/components/EmptyState';
import { MenuItemCard } from '@/components/MenuItemCard';
import { FALLBACK_PRICING, useMenu, useMenuCategories, usePricingRules } from '@/hooks/useMenu';
import { ApiError } from '@/lib/apiClient';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { selectItemCount, selectSubtotal, useCartStore } from '@/stores/cartStore';

/** Debounce so typing "biryani" is one request, not seven. */
function useDebounced<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function MenuPage() {
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [cartOpen, setCartOpen] = useState(false);

  const search = useDebounced(searchInput);

  const { data: categories } = useMenuCategories();
  const { data: pricing } = usePricingRules();
  const {
    data: menu,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useMenu({ category, search: search || undefined });

  const currency = (pricing ?? FALLBACK_PRICING).currency;
  const items = menu?.items ?? [];
  const itemCount = useCartStore(selectItemCount);
  const subtotal = useCartStore(selectSubtotal);

  const activeFilters = useMemo(
    () => Boolean(category) || search.length > 0,
    [category, search],
  );

  function clearFilters() {
    setCategory(undefined);
    setSearchInput('');
  }

  return (
    <div className="pb-28">
      {/* ---------------------------------------------------------------- hero */}
      <section className="bg-app-gradient border-b">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <Badge variant="outline" className="mb-3 backdrop-blur">
            Delivering now · 25–40 min
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Real food, tracked in real time.
          </h1>
          <p className="text-muted-foreground mt-2 max-w-lg text-sm sm:text-base">
            Build your order, check out, and watch it move from the kitchen to your door — live, with
            no refreshing.
          </p>

          <div className="relative mt-6 max-w-md">
            <Search
              className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search dishes, e.g. biryani, pizza, cold brew"
              className="h-11 pl-9 pr-9"
              aria-label="Search the menu"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="text-muted-foreground hover:text-foreground absolute right-2 top-1/2 -translate-y-1/2 rounded p-1"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- categories */}
      <div className="bg-background/90 sticky top-16 z-30 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3">
          <CategoryChip active={!category} onClick={() => setCategory(undefined)}>
            All
          </CategoryChip>

          {categories?.map((entry) => (
            <CategoryChip
              key={entry.id}
              active={category === entry.slug}
              onClick={() => setCategory(category === entry.slug ? undefined : entry.slug)}
            >
              <span aria-hidden="true">{entry.icon}</span>
              {entry.name}
              <span className="text-muted-foreground text-xs tabular-nums">{entry.itemCount}</span>
            </CategoryChip>
          ))}
        </div>
      </div>

      {/* ---------------------------------------------------------------- grid */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {isPending
              ? 'Loading menu…'
              : `${menu?.pagination?.total ?? items.length} dish${
                  (menu?.pagination?.total ?? items.length) === 1 ? '' : 'es'
                }`}
            {/* A refetch on an already-populated grid should be quiet, not a
                full skeleton flash. */}
            {isFetching && !isPending && ' · updating'}
          </p>

          {activeFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="size-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          )}
        </div>

        {isPending && <MenuSkeleton />}

        {isError && (
          <Card className="border-destructive/40 p-6 text-center">
            <p className="font-medium">Could not load the menu</p>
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
            icon={UtensilsCrossed}
            title="No dishes match that"
            description={
              search
                ? `Nothing matched “${search}”. Try a different spelling or clear the filters.`
                : 'This category is empty right now.'
            }
            action={
              activeFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        )}

        {items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <MenuItemCard
                key={item.id}
                item={item}
                currency={currency}
                // Only the first row is likely above the fold.
                eager={index < 3}
              />
            ))}
          </div>
        )}
      </main>

      {/* -------------------------------------------------------- sticky cart */}
      {/* A fixed summary bar means the cart is always one tap away on mobile,
          where the navbar icon is easy to miss while scrolling a long menu. */}
      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-4">
          <div className="bg-card/95 mx-auto flex max-w-md items-center gap-3 rounded-full border p-2 pl-5 shadow-2xl backdrop-blur">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {itemCount} item{itemCount === 1 ? '' : 's'}
              </p>
              <p className="text-muted-foreground text-xs tabular-nums">
                {formatMoney(subtotal, currency)} + fees
              </p>
            </div>
            <Button className="rounded-full" onClick={() => setCartOpen(true)}>
              <ShoppingCart className="size-4" aria-hidden="true" />
              View cart
            </Button>
          </div>
        </div>
      )}

      <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
        active
          ? 'bg-primary text-primary-foreground border-transparent'
          : 'hover:bg-secondary text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function MenuSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="overflow-hidden">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <div className="flex justify-between pt-2">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-7 w-16 rounded-full" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
