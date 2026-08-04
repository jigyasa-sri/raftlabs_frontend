/**
 * API contract types.
 *
 * These mirror raftlabs_backend/src/types/domain.ts. Duplicating them is a
 * deliberate trade-off for two separate repositories: the alternative is a shared
 * package, which needs a monorepo and a build step. See the README's
 * "known trade-offs" section.
 */

export const ORDER_STATUSES = [
  'RECEIVED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthSession {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sortOrder: number;
  itemCount: number;
}

export interface MenuItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isVegetarian: boolean;
  prepMinutes: number;
  rating: number | null;
  tags: string[];
  categoryId: string | null;
  categoryName: string | null;
}

export interface Pagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface OrderItem {
  id: string;
  menuItemId: string | null;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusEvent {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  statusLabel: string;
  nextStatus: OrderStatus | null;
  isTerminal: boolean;
  currency: string;
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  placedAt: string;
  estimatedReadyAt: string | null;
  nextTransitionAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  updatedAt: string;
  itemCount: number;
  items: OrderItem[];
  timeline: OrderStatusEvent[];
}

export interface OrderStats {
  totalOrders: number;
  activeOrders: number;
  delivered: number;
  cancelled: number;
  lifetimeSpend: number;
}

export interface StatusCatalogEntry {
  code: OrderStatus;
  label: string;
  description: string;
  rank: number;
  isTerminal: boolean;
}

export interface PricingRules {
  currency: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  taxRate: number;
}

export interface PlaceOrderPayload {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  items: Array<{ menuItemId: string; quantity: number }>;
}

// -----------------------------------------------------------------------------
// Envelopes
// -----------------------------------------------------------------------------
export interface ApiSuccess<T> {
  data: T;
  meta?: { pagination?: Pagination };
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    issues?: Array<{ field: string; message: string }>;
    retryAfterSeconds?: number;
    requestId?: string;
  };
}
