import { useMemo, useState, type ReactNode } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { CATALOG, prodLabel, type CatalogItem, type ProductKind } from '@/lib/stock';
import { Picto } from './Picto';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// The product catalogue as a scrolling list: the farm's own productions
// first, the rest below, a search box, and « something else » at the end
// for anything missing. Rows are big enough for a thumb, names never cut.
export function CatalogList({ kind, activities, isSelected, onTap, right, onOther, top }: {
  kind: ProductKind;
  activities: string[];
  isSelected?: (c: CatalogItem) => boolean;
  onTap: (c: CatalogItem) => void;
  right?: (c: CatalogItem) => ReactNode;
  onOther: (name: string) => void;
  top?: ReactNode;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const all = CATALOG.filter((c) => c.kind === kind);
  const matches = useMemo(() => {
    const f = fold(q.trim());
    return f ? all.filter((c) => fold(t(prodLabel(c.id))).includes(f)) : all;
  }, [q, kind, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const ours = (c: CatalogItem) => kind === 'input' || !activities.length || !c.activity || activities.includes(c.activity);
  const mine = matches.filter(ours);
  const others = matches.filter((c) => !ours(c));

  const row = (c: CatalogItem) => {
    const on = isSelected?.(c) ?? false;
    return (
      <li key={c.id} className={`flex min-h-[68px] items-center gap-3 py-2 pl-3 pr-2 transition-colors duration-150 ${on ? 'bg-brand-soft' : ''}`}>
        <button type="button" aria-pressed={on} onClick={() => onTap(c)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 text-left">
          <span className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-full ${on ? 'bg-surface' : 'bg-sunken'}`}>
            <Picto name={c.picto} size={34} />
            {c.tint && <span className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full ring-2 ring-surface ${c.tint}`} aria-hidden="true" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-bold leading-tight">{t(prodLabel(c.id))}</span>
            <span className="block text-[14px] text-muted">{t(`unit.${c.unit}` as TKey)}</span>
          </span>
          {!on && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sunken text-ink" aria-hidden="true"><Plus className="h-5 w-5" strokeWidth={2.5} /></span>}
        </button>
        {on && right?.(c)}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" strokeWidth={2} />
        <input type="text" enterKeyHint="search" autoComplete="off" className="field pl-12 pr-12" placeholder={t('catalog.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('catalog.search')} />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label={t('common.close')} className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted">
            <X className="h-5 w-5" />
          </button>
        )}
      </label>
      {top}
      {mine.length > 0 && (
        <section>
          {others.length > 0 && activities.length > 0 && kind !== 'input' && <h2 className="mb-2 text-[15px] font-bold text-muted">{t('catalog.yours')}</h2>}
          <ul className="list">{mine.map(row)}</ul>
        </section>
      )}
      {others.length > 0 && (
        <section>
          {mine.length > 0 && <h2 className="mb-2 text-[15px] font-bold text-muted">{t('catalog.others')}</h2>}
          <ul className="list">{others.map(row)}</ul>
        </section>
      )}
      {matches.length === 0 && <p className="text-center text-[15px] text-muted">{t('catalog.none', { q: q.trim() })}</p>}
      <button type="button" onClick={() => onOther(q.trim())}
        className="flex min-h-[64px] items-center gap-3 rounded-3xl border-2 border-dashed border-line/20 px-4 text-left active:bg-sunken">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sunken"><Plus className="h-6 w-6" strokeWidth={2.5} /></span>
        <span className="text-[17px] font-bold">{q.trim() ? t('catalog.addNamed', { q: q.trim() }) : t('setup.other')}</span>
      </button>
    </div>
  );
}
