import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { MenuItem } from "@/types/api";

export const MAX_QUANTITY_PER_ITEM = 50;

/**
 * A cart line stores a *snapshot* of the menu item, not a reference.
 *
 * The cart is persisted, so a user can return tomorrow to find the price
 * changed. Snapshotting means the cart still renders (name, image, price) rather
 * than showing gaps, and the price shown is clearly the one from when they added
 * it. The server re-prices from menu_items at checkout regardless, so a stale
 * snapshot can never result in a wrong charge — only in a total that differs
 * from the preview, which the checkout page surfaces.
 */
export interface CartLine {
  menuItemId: string;
  name: string;
  price: number;
  imageUrl: string | null;
  isVegetarian: boolean;
  prepMinutes: number;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  /** Adds an item, or increases its quantity if already present. */
  addItem: (item: MenuItem, quantity?: number) => void;
  removeItem: (menuItemId: string) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  increment: (menuItemId: string) => void;
  decrement: (menuItemId: string) => void;
  clear: () => void;
}

function clampQuantity(quantity: number): number {
  // Guards against a fractional or absurd value reaching the API, where the
  // server would reject the whole order.
  return Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY_PER_ITEM);
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],

      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find(
            (line) => line.menuItemId === item.id,
          );

          if (existing) {
            return {
              lines: state.lines.map((line) =>
                line.menuItemId === item.id
                  ? {
                      ...line,
                      quantity: clampQuantity(line.quantity + quantity),
                    }
                  : line,
              ),
            };
          }

          return {
            lines: [
              ...state.lines,
              {
                menuItemId: item.id,
                name: item.name,
                price: item.price,
                imageUrl: item.imageUrl,
                isVegetarian: item.isVegetarian,
                prepMinutes: item.prepMinutes,
                quantity: clampQuantity(quantity),
              },
            ],
          };
        }),

      removeItem: (menuItemId) =>
        set((state) => ({
          lines: state.lines.filter((line) => line.menuItemId !== menuItemId),
        })),

      setQuantity: (menuItemId, quantity) =>
        set((state) => {
          // Setting a quantity of zero or less means "remove", which is what a
          // user expects when they clear the number input.
          if (quantity < 1) {
            return {
              lines: state.lines.filter(
                (line) => line.menuItemId !== menuItemId,
              ),
            };
          }
          return {
            lines: state.lines.map((line) =>
              line.menuItemId === menuItemId
                ? { ...line, quantity: clampQuantity(quantity) }
                : line,
            ),
          };
        }),

      increment: (menuItemId) =>
        set((state) => ({
          lines: state.lines.map((line) =>
            line.menuItemId === menuItemId
              ? { ...line, quantity: clampQuantity(line.quantity + 1) }
              : line,
          ),
        })),

      decrement: (menuItemId) =>
        set((state) => ({
          lines: state.lines
            .map((line) =>
              line.menuItemId === menuItemId
                ? { ...line, quantity: line.quantity - 1 }
                : line,
            )
            // A decrement from 1 removes the line rather than leaving a zero.
            .filter((line) => line.quantity > 0),
        })),

      clear: () => set({ lines: [] }),
    }),
    {
      name: "RaftFood.cart",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // Only the lines are worth persisting; actions are recreated on load.
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
);

// -----------------------------------------------------------------------------
// Derived values
// -----------------------------------------------------------------------------
export const selectItemCount = (state: CartState): number =>
  state.lines.reduce((total, line) => total + line.quantity, 0);

export const selectSubtotal = (state: CartState): number =>
  // Rounded to 2dp because repeated float addition of prices like 329.00 can
  // leave a trailing 0.000000001 that would render as a long decimal.
  Number(
    state.lines
      .reduce((total, line) => total + line.price * line.quantity, 0)
      .toFixed(2),
  );

export const selectQuantityOf =
  (menuItemId: string) =>
  (state: CartState): number =>
    state.lines.find((line) => line.menuItemId === menuItemId)?.quantity ?? 0;

/** Longest prep time in the cart — the kitchen works in parallel. */
export const selectPrepMinutes = (state: CartState): number =>
  state.lines.reduce((longest, line) => Math.max(longest, line.prepMinutes), 0);

export interface CartTotals {
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
  freeDeliveryShortfall: number;
}

/**
 * Preview of what checkout will cost, using the rules the server published via
 * GET /orders/pricing. Advisory: the order's real total is computed in SQL.
 */
export function calculateTotals(
  subtotal: number,
  rules: {
    deliveryFee: number;
    freeDeliveryThreshold: number;
    taxRate: number;
  },
): CartTotals {
  const qualifiesForFreeDelivery = subtotal >= rules.freeDeliveryThreshold;
  const deliveryFee =
    subtotal === 0 || qualifiesForFreeDelivery ? 0 : rules.deliveryFee;
  const taxAmount = Number((subtotal * rules.taxRate).toFixed(2));

  return {
    subtotal,
    deliveryFee,
    taxAmount,
    total: Number((subtotal + deliveryFee + taxAmount).toFixed(2)),
    freeDeliveryShortfall: qualifiesForFreeDelivery
      ? 0
      : Number((rules.freeDeliveryThreshold - subtotal).toFixed(2)),
  };
}
