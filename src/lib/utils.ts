import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges class names and resolves Tailwind conflicts.
 *
 * `clsx` handles conditionals; `twMerge` makes the *last* conflicting utility
 * win, so a caller can pass `className="px-8"` to a component whose default is
 * `px-4` and actually get 8. Without it both classes land and the winner depends
 * on stylesheet order.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
