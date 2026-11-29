import type { PictoName } from '@/lib/pictos';

// A 3D colour drawing (Fluent Emoji 3D): understood without reading.
// Files are precached by the service worker, so they show offline.
export function Picto({ name, size = 32, className = '', label }: { name: PictoName; size?: number; className?: string; label?: string }) {
  return (
    <img
      src={`/pictos/${name}.webp`}
      width={size}
      height={size}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      draggable={false}
      decoding="async"
      className={`shrink-0 select-none ${className}`}
    />
  );
}
export type { PictoName };
