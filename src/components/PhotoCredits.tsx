import { useI18n } from '@/i18n';
import { CROP_PHOTOS } from '@/lib/cropPhotos';
import { cropLabel } from '@/lib/crops';

// The product photos come from Wikimedia Commons under free licences, most
// of which ask to name the author: they are named here.
export function PhotoCredits() {
  const { t } = useI18n();
  const rows = Object.entries(CROP_PHOTOS).map(([id, p]) => ({ id, name: t(cropLabel(id)), ...p })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div>
      <p className="mb-3 text-[15px] text-muted">{t('credits.help')}</p>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3">
            <img src={`/photos/${r.id}.webp`} alt="" aria-hidden="true" loading="lazy" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
            <span className="min-w-0 flex-1 text-[14px] leading-snug">
              <span className="block font-bold">{r.name}</span>
              <a href={r.src} target="_blank" rel="noopener noreferrer" className="block truncate text-muted underline">{r.by} · {r.lic}</a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
