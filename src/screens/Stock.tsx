import { Link } from 'react-router-dom';
import { useI18n, type TKey } from '@/i18n';
import { useStock } from '@/lib/hooks';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { Picto, type PictoName } from '@/components/Picto';
import { ShopCard } from '@/components/ShopCard';

export const isLow = (p: { onHand: number; lowStock: number | null }) => p.lowStock != null && p.onHand <= p.lowStock;

export default function Stock() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const stock = useStock(farm?.id);
  const cur = farm?.currency ?? 'XOF';
  const groups = (['produce', 'animal', 'input'] as const)
    .map((k) => ({ kind: k, items: (stock ?? []).filter((p) => p.kind === k) }))
    .filter((g) => g.items.length);

  return (
    <div className="pb-[96px]">
      <header className="safe-top">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-4 pt-4">
          <Picto name="package" size={34} />
          <h1 className="text-[24px] font-extrabold">{t('stock.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-4">
        {stock && stock.length === 0 && (
          <div className="card flex items-start gap-3 p-4">
            <Picto name="basket" size={44} />
            <p className="text-[15px] leading-relaxed text-muted">{t('stock.empty')}</p>
          </div>
        )}
        {groups.map((g) => (
          <section key={g.kind}>
            <h2 className="mb-2 px-1 text-[16px] font-extrabold text-muted">{t(`stock.kind.${g.kind}` as TKey)}</h2>
            <ul className="grid grid-cols-2 gap-3">
              {g.items.map((p) => (
                <li key={p.id}>
                  <Link to={`/stock/${p.id}`} className={`card relative flex min-h-[148px] flex-col items-center justify-center gap-1 p-3 text-center active:scale-[0.97] ${isLow(p) ? 'ring-2 ring-harvest' : ''}`}>
                    {isLow(p) && <span className="absolute left-2 top-2 rounded-full bg-harvest-soft px-2 py-0.5 text-[11px] font-extrabold">{t('stock.low')}</span>}
                    {p.dirty === 1 && <span className="absolute right-2 top-2"><Picto name="cloud" size={16} /></span>}
                    <Picto name={p.picto as PictoName} size={52} />
                    <span className="line-clamp-1 text-[15px] font-bold">{p.name}</span>
                    <span className="num text-[22px] leading-tight">{p.onHand} <span className="text-[14px] font-bold text-muted">{t(`unit.${p.unit}` as TKey)}</span></span>
                    {p.price != null && p.onHand > 0 && <span className="num text-[13px] text-income">{formatMoney(p.onHand * p.price, cur, locale)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <Link to="/stock/new" className="btn-primary w-full"><Picto name="plus" size={24} />{t('stock.add')}</Link>
        <ShopCard itemsForSale={(stock ?? []).filter((p) => p.forSale && p.price && p.onHand > 0).length} />
      </main>
    </div>
  );
}
