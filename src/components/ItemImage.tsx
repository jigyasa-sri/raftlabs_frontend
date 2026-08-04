import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ItemImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  /** Rendered eagerly for above-the-fold images; lazily otherwise. */
  eager?: boolean;
}

/**
 * Menu photograph with a graceful fallback.
 *
 * Seed images are hosted on Unsplash, so they can 404, be blocked by a network,
 * or simply be missing for an item an admin added. A broken-image icon looks like
 * a bug; a styled placeholder looks intentional. The fallback derives its hue
 * from the item name so the same dish always gets the same colour, which keeps a
 * grid of placeholders looking deliberate rather than random.
 */
export function ItemImage({ src, alt, className, eager = false }: ItemImageProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  if (showFallback) {
    // Cheap deterministic hash -> hue. Not cryptographic, just stable.
    const hue = [...alt].reduce((total, character) => total + character.charCodeAt(0), 0) % 360;

    return (
      <div
        className={cn(
          'text-foreground/25 flex items-center justify-center overflow-hidden',
          className,
        )}
        style={{
          backgroundImage: `linear-gradient(140deg, hsl(${hue} 45% 62% / 0.35), hsl(${
            (hue + 40) % 360
          } 55% 45% / 0.25))`,
        }}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="size-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
