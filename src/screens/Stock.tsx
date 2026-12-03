import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { AddFab } from '@/components/AddFab';
import { useI18n, type TKey } from '@/i18n';
import { useStock } from '@/lib/hooks';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { Picto, type PictoName } from '@/components/Picto';

export const isLow = (p: { onHand: number; lowStock: number | null }) => p.lowStock != null && p.onHand <= p.lowStock;

export default function Stock() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const stock = useStock(farm?.id);
  const cur = farm?.currency ?? 'XOF';
  const groups = (['produce', 'animal', 'input'] as const)
    .map((k) => ({ kind: k, items: (stock ?? []).filter((p) => p.kind === k) }))
    .filter((g) => g.items.length);

  const lowCount = (stock ?? []).filter(isLow).length;
  return (
    <div className="pb-[164px]">
      <AddFab to="/stock/new" label={t('common.add')} />
      <header className="safe-top">
        <div className="pagne-strip pagne-peul-indigo" aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center justify-between gap-3 px-4 pt-2">
          <h1 className="min-w-0 truncate text-[26px] font-extrabold tracking-[-0.02em]">{t('stock.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 pt-4">
        {lowCount > 0 && (
          <p role="status" className="alert-warn"><AlertTriangle className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />{t('stock.lowCount', { n: lowCount })}</p>
        )}
        {stock && stock.length === 0 && (
          <div className="flex flex-col items-center gap-4 pt-8 text-center">
            <Picto name="basket" size={72} />
            <p className="max-w-[32ch] text-[16px] leading-relaxed text-muted">{t('stock.empty')}</p>
          </div>
        )}
        {groups.map((g) => (
          <section key={g.kind} aria-labelledby={`k-${g.kind}`}>
            <h2 id={`k-${g.kind}`} className="section-title mb-3">{t(`stock.kind.${g.kind}` as TKey)}</h2>
            <ul className="list">
              {g.items.map((p) => (
                <li key={p.id}>
                  <Link to={`/stock/${p.id}`} className="flex min-h-[72px] items-center gap-3 px-4 py-2 transition-colors duration-150 active:bg-sunken">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name={p.picto as PictoName} size={42} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold">{p.name}</span>
                      <span className="block truncate text-[14px] text-muted">
                        {isLow(p) ? <span className="inline-flex items-center gap-1 rounded-full bg-harvest-soft px-2 py-0.5 text-[13px] font-extrabold text-ink">⚠ {t('stock.low')}</span> : p.price != null && p.onHand > 0 ? <span className="num">{formatMoney(p.onHand * p.price, cur, locale)}</span> : '\u00a0'}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[20px]">{p.onHand} <span className="text-[14px] font-normal text-muted">{t(`unit.${p.unit}` as TKey)}</span></span>
                    {p.dirty === 1 && <span className="h-2 w-2 shrink-0 rounded-full bg-harvest" aria-label={t('sync.pending', { n: 1 })} />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <Link to="/shop" className="card flex min-h-[64px] items-center gap-3 px-4 transition-colors duration-150 active:bg-sunken">
          <Picto name="convenience-store" size={32} />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-medium">{t('shop.title')}</span>
            <span className="block truncate text-[14px] text-muted">{t('shop.help')}</span>
          </span>
          <ChevronRight className="icon" />
        </Link>
      </main>
    </div>
  );
}
