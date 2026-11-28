import { PICTOS, type PictoName } from '@/lib/pictos.gen';

// A colour drawing (Fluent Emoji Flat): understood without reading.
export function Picto({ name, size = 32, className = '', label }: { name: PictoName; size?: number; className?: string; label?: string }) {
  const p = PICTOS[name];
  return (
    <svg
      viewBox={`0 0 ${p.w} ${p.h}`}
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: p.body }}
    />
  );
}
export type { PictoName };
