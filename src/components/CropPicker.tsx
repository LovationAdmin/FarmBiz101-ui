import { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { actLabel } from '@/lib/categories';
import { commonIn, cropLabel, cropName, cropsOf, fold, isKnownCrop, ownCrop, regionOf } from '@/lib/crops';
import { guessCountry } from '@/lib/countries';
import { useSession } from '@/lib/session';
import { activityPicto } from '@/lib/projects';
import { Picto } from './Picto';
import { Sheet } from './Sheet';

// The products of one production: a list to tick, a search on top, and the
// farmer's own words when the product is not there.
export function CropPicker({ act, value, onDone, onClose }: { act: string; value: string[]; onDone: (next: string[]) => void; onClose: () => void }) {
  const { t } = useI18n();
  const [sel, setSel] = useState(value);
  const [q, setQ] = useState('');
  const { user } = useSession();
  // The products common where the farmer is come first; the others follow,
  // so a farmer in Peru sees quinoa and cuy before fonio and teff.
  const region = regionOf(user?.country ?? guessCountry().code);
  const list = useMemo(() => {
    const all = cropsOf(act);
    return [...all.filter((c) => commonIn(c, region)), ...all.filter((c) => !commonIn(c, region))];
  }, [act, region]);
  const mine = sel.filter((c) => !isKnownCrop(c));
  const shown = useMemo(() => {
    const f = fold(q);
    return f ? list.filter((c) => fold(t(cropLabel(c.id))).includes(f)) : list;
  }, [q, list, t]);
  const exact = !!q.trim() && [...list.map((c) => t(cropLabel(c.id))), ...mine.map((c) => cropName(c, t))].some((n) => fold(n) === fold(q));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  function addOwn() {
    const id = ownCrop(act, q);
    if (!q.trim() || sel.includes(id)) return;
    setSel((s) => [...s, id]); setQ('');
  }

  const Row = ({ id, label, picto, own = false }: { id: string; label: string; picto: Parameters<typeof Picto>[0]['name']; own?: boolean }) => {
    const on = sel.includes(id);
    return (
      <li>
        <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(id)}
          className={`flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-3 text-left transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] ${on ? 'bg-income-soft' : ''}`}>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-sunken"><Picto name={picto} size={34} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-bold">{label}</span>
            {own && <span className="block text-[13px] text-muted">{t('proj.yourWords')}</span>}
          </span>
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition-colors duration-150 ${on ? 'border-income bg-income text-white' : 'border-line/[0.18]'}`} aria-hidden="true">
            {on && <Check className="h-5 w-5" strokeWidth={3.5} />}
          </span>
        </button>
      </li>
    );
  };

  return (
    <Sheet title={t(actLabel(act))} onClose={onClose}>
      <div className="sticky -top-4 z-10 -mx-4 bg-surface px-4 pb-3 pt-1">
        <div className="flex items-center gap-2 rounded-2xl border-2 border-line/[0.12] bg-bg px-3 focus-within:border-indigo">
          <Search className="h-5 w-5 shrink-0 text-muted" strokeWidth={2.5} aria-hidden="true" />
          <input type="text" inputMode="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} maxLength={28} enterKeyHint="done"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!exact && q.trim()) addOwn(); else if (shown.length === 1) { toggle(shown[0].id); setQ(''); } } }}
            placeholder={t('proj.searchOrWrite')} aria-label={t('proj.searchOrWrite')}
            className="min-w-0 flex-1 bg-transparent py-3.5 text-[17px] font-semibold placeholder:font-medium placeholder:text-faint focus:outline-none" />
          {q && <button type="button" onClick={() => setQ('')} aria-label={t('common.cancel')} className="grid h-9 w-9 place-items-center rounded-full bg-sunken"><X className="h-4 w-4" strokeWidth={3} /></button>}
        </div>
      </div>

      {/* A steady height: the sheet does not jump while the list filters. */}
      <ul className="flex min-h-[52dvh] flex-col gap-1 content-start">
        {q.trim() && !exact && (
          <li>
            <button type="button" onClick={addOwn}
              className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border-2 border-dashed border-income/40 px-3 text-left active:scale-[0.98]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-income text-white"><Plus className="h-7 w-7" strokeWidth={3} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-extrabold">{t('proj.addOwn', { name: q.trim() })}</span>
                <span className="block text-[13px] text-muted">{t('proj.addOwnHelp')}</span>
              </span>
            </button>
          </li>
        )}
        {mine.filter((c) => !q || fold(cropName(c, t)).includes(fold(q))).map((c) => <Row key={c} id={c} label={cropName(c, t)} picto={activityPicto(act)} own />)}
        {shown.map((c, i) => {
          const head = !q && region && (i === 0 ? commonIn(c, region) && shown.some((x) => !commonIn(x, region)) : commonIn(shown[i - 1], region) && !commonIn(c, region));
          return [
            head && <li key={`h-${c.id}`} className={`px-3 pb-1 text-[13px] font-bold text-muted ${i ? 'pt-4' : 'pt-1'}`}>{t(i ? 'proj.elsewhere' : 'proj.commonHere')}</li>,
            <Row key={c.id} id={c.id} label={t(cropLabel(c.id))} picto={c.picto} />,
          ];
        })}
        {!shown.length && !q.trim() && <li className="p-3 text-[15px] text-muted">{t('proj.writeYours')}</li>}
      </ul>

      <div className="sticky -bottom-8 -mx-4 mt-3 bg-surface px-4 pb-8 pt-3">
        <button type="button" className="btn-primary w-full" onClick={() => onDone(sel)}>
          {sel.length ? t('proj.doneN', { n: sel.length }) : t('proj.doneNone')}
        </button>
      </div>
    </Sheet>
  );
}
