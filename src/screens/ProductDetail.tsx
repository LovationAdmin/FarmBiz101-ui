import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { db, type StockMove } from '@/lib/db';
import { dayLabel, today, yesterday } from '@/lib/dates';
import { useStock } from '@/lib/hooks';
import { formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { purchaseCategory, saleCategory } from '@/lib/stock';
import { deleteMove, deleteProduct, newId, saveMove } from '@/lib/sync';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { isLow } from './Stock';

type Action = { id: string; picto: PictoName; key: TKey; move?: StockMove['type']; sell?: boolean; buy?: boolean; tone: string };

// One product: what is left, and big picture buttons for what happens to it.
export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const stock = useStock(farm?.id);
  const p = stock?.find((x) => x.id === id);
  const [action, setAction] = useState<Action | null>(null);
  const [qty, setQty] = useState('');
  const [day, setDay] = useState(today());
  const [note, setNote] = useState('');
  const cur = farm?.currency ?? 'XOF';
  const unit = p ? t(`unit.${p.unit}` as TKey) : '';

  const history = useLiveQuery(async () => {
    if (!id) return [];
    const [moves, txs] = await Promise.all([
      db.moves.where('productId').equals(id).toArray(),
      farm ? db.txs.where('[farmId+productId]').equals([farm.id, id]).toArray() : [],
    ]);
    type Row = { key: string; day: string; at: number; picto: PictoName; label: string; delta: string; tone: string; to?: string; moveId?: string };
    const rows: Row[] = [
      ...moves.filter((m) => !m.deleted).map((m) => ({
        key: m.id, day: m.occurredOn, at: m.createdAt, moveId: m.id,
        picto: (m.type === 'in' ? 'plus' : m.type === 'count' ? 'memo' : m.type === 'use' ? 'hammer-and-wrench' : 'skull') as PictoName,
        label: t(m.type === 'in' ? 'stock.added' : m.type === 'count' ? 'stock.counted' : m.type === 'use' ? 'stock.used' : 'stock.lost') + (m.note ? ` · ${m.note}` : ''),
        delta: m.type === 'count' ? `= ${m.quantity}` : `${m.type === 'in' ? '+' : '−'}${m.quantity}`,
        tone: m.type === 'in' ? 'text-income' : m.type === 'count' ? 'text-ink' : 'text-expense',
      })),
      ...txs.filter((x) => !x.deleted && x.quantity).map((x) => ({
        key: x.id, day: x.occurredOn, at: x.createdAt, to: `/edit/${x.id}`,
        picto: (x.kind === 'income' ? 'money-bag' : 'shopping-cart') as PictoName,
        label: `${t(x.kind === 'income' ? 'stock.sold' : 'stock.bought')} · ${formatMoney(x.amount, cur, locale)}${x.party ? ` · ${x.party}` : ''}`,
        delta: `${x.kind === 'income' ? '−' : '+'}${x.quantity}`,
        tone: x.kind === 'income' ? 'text-expense' : 'text-income',
      })),
    ];
    return rows.sort((a, b) => (a.day === b.day ? b.at - a.at : a.day < b.day ? 1 : -1));
  }, [id, farm, locale, cur]);

  const actions = useMemo<Action[]>(() => {
    if (!p) return [];
    const count: Action = { id: 'count', picto: 'memo', key: 'stock.counted', move: 'count', tone: '' };
    if (p.kind === 'input') return [
      { id: 'buy', picto: 'shopping-cart', key: 'stock.bought', buy: true, tone: '!bg-income-soft' },
      { id: 'use', picto: 'hammer-and-wrench', key: 'stock.used', move: 'use', tone: '!bg-expense-soft' },
      { id: 'loss', picto: 'skull', key: 'stock.lost', move: 'loss', tone: '!bg-expense-soft' },
      count,
    ];
    return [
      { id: 'in', picto: p.kind === 'animal' ? 'plus' : 'basket', key: p.kind === 'animal' ? 'stock.born' : 'stock.harvested', move: 'in', tone: '!bg-income-soft' },
      { id: 'sell', picto: 'money-bag', key: 'stock.sold', sell: true, tone: '!bg-income-soft' },
      { id: 'loss', picto: 'skull', key: p.kind === 'animal' ? 'stock.died' : 'stock.lost', move: 'loss', tone: '!bg-expense-soft' },
      count,
    ];
  }, [p]);

  if (!p) return null;

  function choose(a: Action) {
    say(t(a.key));
    if (a.sell || a.buy) {
      const kind = a.sell ? 'income' : 'expense';
      navigate(`/add/${kind}`, {
        state: {
          draft: {
            kind, productId: p!.id, quantity: 1, unit: p!.unit, unitPrice: a.sell ? p!.price : null,
            category: a.sell ? saleCategory(p!) : purchaseCategory(p!), activity: p!.activity,
          },
        },
      });
      return;
    }
    setAction(a);
    setQty('');
    setDay(today());
    setNote('');
  }

  async function saveAction() {
    const q = parseAmount(qty);
    if (!farm || !action?.move || !(q >= 0) || (q === 0 && action.move !== 'count')) return;
    await saveMove({ id: newId(), farmId: farm.id, productId: p!.id, type: action.move, quantity: q, occurredOn: day, note: note.trim() });
    toast.success(t('stock.moveSaved'));
    say(`${t('stock.moveSaved')}`);
    setAction(null);
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
          <button onClick={() => navigate('/stock')} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[20px] font-extrabold">{p.name}</h1>
          <Link to={`/stock/${p.id}/edit`} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('stock.edit')}>
            <Pencil className="h-5 w-5" />
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        <section className={`card flex items-center gap-4 p-4 ${isLow(p) ? 'bg-harvest-soft' : ''}`}>
          <Picto name={p.picto as PictoName} size={72} />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-muted">{t('stock.inStock')}{isLow(p) ? ` · ${t('stock.low')}` : ''}</p>
            <p className="num text-[40px] leading-tight">{p.onHand} <span className="text-[18px] text-muted">{unit}</span></p>
            {p.price != null && <p className="num text-[15px] text-income">{t('stock.value')} : {formatMoney(Math.max(0, p.onHand) * p.price, cur, locale)}</p>}
          </div>
          <SpeakButton text={`${p.name}. ${t('stock.inStock')} ${p.onHand} ${unit}`} className="!bg-sunken" />
        </section>

        <div className="grid grid-cols-4 gap-2">
          {actions.map((a) => (
            <button key={a.id} type="button" onClick={() => choose(a)} aria-pressed={action?.id === a.id}
              className={`tile min-h-[92px] px-1 text-[13px] ${a.tone}`}>
              <Picto name={a.picto} size={36} />{t(a.key)}
            </button>
          ))}
        </div>

        {action && (
          <section className="card flex flex-col gap-4 p-4" aria-live="polite">
            <h2 className="flex items-center gap-2 text-[18px] font-extrabold"><Picto name={action.picto} size={28} />{t(action.key)}</h2>
            <div>
              <label htmlFor="mqty" className="label">{t('stock.howMany')} ({unit})</label>
              {action.move === 'count' && <p className="-mt-1 mb-2 text-[14px] text-muted">{t('stock.countHelp')}</p>}
              <input id="mqty" autoFocus inputMode="decimal" className="field num text-[28px]" placeholder="0" value={qty}
                onChange={(e) => setQty(e.target.value.replace(/[^\d\s.,]/g, ''))} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={day === today()} onClick={() => setDay(today())}>{t('entry.today')}</button>
              <button type="button" className="chip" aria-pressed={day === yesterday()} onClick={() => setDay(yesterday())}>{t('entry.yesterday')}</button>
            </div>
            <input className="field" placeholder={t('entry.note')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-ghost" onClick={() => setAction(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn-primary" disabled={!qty} onClick={saveAction}>{t('entry.save')}</button>
            </div>
          </section>
        )}

        <section className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-extrabold"><Picto name="spiral-calendar" size={26} />{t('stock.history')}</h2>
          {history && history.length === 0 && <p className="text-[15px] text-muted">{t('stock.noHistory')}</p>}
          <ul className="flex flex-col gap-2">
            {history?.map((h) => {
              const body = (
                <>
                  <Picto name={h.picto} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{h.label}</span>
                    <span className="block text-[13px] text-muted">{dayLabel(h.day, locale, t)}</span>
                  </span>
                  <span className={`num shrink-0 text-[18px] ${h.tone}`}>{h.delta}</span>
                </>
              );
              return (
                <li key={h.key}>
                  {h.to ? (
                    <Link to={h.to} className="flex items-center gap-3 rounded-2xl p-2 active:bg-sunken">{body}</Link>
                  ) : (
                    <div className="flex items-center gap-3 rounded-2xl p-2">
                      {body}
                      <button type="button" onClick={() => deleteMove(h.moveId!)} className="grid h-9 w-9 place-items-center rounded-full text-muted active:bg-sunken" aria-label={t('entry.delete')}>
                        <Picto name="wastebasket" size={20} />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <button type="button" className="btn-ghost text-[15px] text-expense"
          onClick={async () => { if (confirm(t('stock.deleteConfirm'))) { await deleteProduct(p.id); navigate('/stock', { replace: true }); } }}>
          <Picto name="wastebasket" size={22} />{t('stock.delete')}
        </button>
      </main>
    </div>
  );
}
