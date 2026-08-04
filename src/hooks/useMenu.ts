import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { menuApi, ordersApi } from '@/api/endpoints';
import type { MenuCategory, MenuItem, Pagination, PricingRules } from '@/types/api';

/**
 * Query keys as a single object, so an invalidation can never miss a cache entry
 * because a key was spelled differently at another call site.
 */
export const menuKeys = {
  all: ['menu'] as const,
  list: (params: { category?: string; search?: string; includeUnavailable?: boolean }) =>
    ['menu', 'list', params] as const,
  categories: ['menu', 'categories'] as const,
  pricing: ['pricing'] as const,
};

export interface UseMenuParams {
  category?: string | undefined;
  search?: string | undefined;
  includeUnavailable?: boolean;
}

export function useMenu(
  params: UseMenuParams = {},
): UseQueryResult<{ items: MenuItem[]; pagination: Pagination | undefined }> {
  return useQuery({
    queryKey: menuKeys.list({
      ...(params.category ? { category: params.category } : {}),
      ...(params.search ? { search: params.search } : {}),
      ...(params.includeUnavailable ? { includeUnavailable: true } : {}),
    }),
    queryFn: () => menuApi.list({ ...params, limit: 100 }),
    // The menu barely changes during a session, so serve it from cache for a
    // minute rather than refetching on every navigation back to the list.
    staleTime: 60_000,
    // Keeping the previous page visible while a new filter loads avoids the grid
    // collapsing to skeletons on every keystroke of the search box.
    placeholderData: (previous) => previous,
  });
}

export function useMenuCategories(): UseQueryResult<MenuCategory[]> {
  return useQuery({
    queryKey: menuKeys.categories,
    queryFn: menuApi.categories,
    // Reference data: cache aggressively.
    staleTime: 10 * 60_000,
  });
}

/**
 * Pricing rules from the server, so the cart's preview matches what checkout
 * will charge. Falls back to the documented defaults if the request fails, so a
 * blip degrades the preview rather than blocking checkout.
 */
export function usePricingRules(): UseQueryResult<PricingRules> {
  return useQuery({
    queryKey: menuKeys.pricing,
    queryFn: ordersApi.pricing,
    staleTime: 10 * 60_000,
    retry: 1,
  });
}

export const FALLBACK_PRICING: PricingRules = {
  currency: 'INR',
  deliveryFee: 40,
  freeDeliveryThreshold: 500,
  taxRate: 0.05,
};
