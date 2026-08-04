import type * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Loading placeholder. Marked aria-hidden because a screen reader should hear
 * the surrounding live region's "Loading menu…" once, not narrate a dozen empty
 * boxes.
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('bg-muted animate-pulse-soft rounded-md', className)}
      {...props}
    />
  );
}

export { Skeleton };
