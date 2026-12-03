import { CROP_PHOTOS } from '@/lib/cropPhotos';
import { cropPicto } from '@/lib/crops';
import { activityPicto } from '@/lib/projects';
import { Picto } from './Picto';

// A product's picture: a real photo when the catalogue has one (the farmer
// recognises the exact product: maad, bissap, niébé…), else its 3D picto.
// `box` sets the tile's size and corners; the photo fills it.
export function CropThumb({ id, act, box, picto, label }: { id: string; act: string; box: string; picto: number; label?: string }) {
  if (CROP_PHOTOS[id]) {
    return (
      <img src={`/photos/${id}.webp`} alt={label ?? ''} aria-hidden={label ? undefined : true} draggable={false} decoding="async" loading="lazy"
        className={`shrink-0 select-none bg-sunken object-cover ${box}`} />
    );
  }
  return <span className={`grid shrink-0 place-items-center bg-sunken ${box}`}><Picto name={cropPicto(id) ?? activityPicto(act)} size={picto} /></span>;
}
