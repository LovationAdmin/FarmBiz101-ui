import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { getOrders, updateOrder, type Order, type OrderStatus } from '@/lib/shop';
import { syncNow } from '@/lib/sync';
import { Picto, type PictoName } from '@/components/Picto';

const TONE: Record<OrderStatus, string> = {
  new: 'bg-harvest-soft', accepted: 'bg-brand-soft', delivered: 'bg-income-soft', rejected: 'bg-sunken', cancelled: 'bg-sunken',
};

// Orders placed from the shop link: accept, deliver (the sale then goes into
// the ledger and out of the stock), or decline.
export default function Orders() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { farm } = useSession();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [delivering, setDelivering] = useState<string | null>(null);
  const cur = farm?.currency ?? 'XOF';

  const load = useCallback(async () => {
    if (!farm) return;
    try { setOrders(await getOrders(farm.id)); setError(''); } catch (e) { setError(errorMessage(e, t)); }
  }, [farm, t]);
  useEffect(() => { void load(); }, [load]);

  async function move(o: Order, status: OrderStatus, paid = true) {
    if (!farm) return;
    try {
      await updateOrder(farm.id, o.id, status, paid);
      if (status === 'delivered') { toast.success(t('orders.done')); await syncNow(); }
      setDelivering(null);
      await load();
    } catch (e) {
      toast.error(errorMessage(e, t));
    }
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
          <button onClick={() => navigate(-1)} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" />
          </button>
          <Picto name="receipt" size={30} />
          <h1 className="flex-1 text-[20px] font-extrabold">{t('orders.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-3 px-4 pt-2">
        {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
        {orders && orders.length === 0 && (
          <div className="card flex items-center gap-3 p-4"><Picto name="convenience-store" size={40} /><p className="text-[15px] text-muted">{t('orders.none')}</p></div>
        )}
        {orders?.map((o) => (
          <article key={o.id} className="card flex flex-col gap-3 p-4">
            <div className="flex items-start gap-3">
              <Picto name="bust-in-silhouette" size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-extrabold">{o.buyer_name}</p>
                <p className="text-[13px] text-muted">{new Date(o.created_at).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold ${TONE[o.status]}`}>{t(`orders.status.${o.status}` as TKey)}</span>
            </div>
            <ul className="flex flex-col gap-1.5">
              {o.items.map((i, k) => (
                <li key={k} className="flex items-center gap-2 text-[15px]">
                  <Picto name={(i.picto || 'package') as PictoName} size={24} />
                  <span className="min-w-0 flex-1 truncate"><span className="num">{i.quantity}</span> {t(`unit.${i.unit}` as TKey)} · {i.name}</span>
                  <span className="num">{formatMoney(i.quantity * i.unit_price, cur, locale)}</span>
                </li>
              ))}
            </ul>
            {o.note && <p className="rounded-2xl bg-sunken p-2.5 text-[14px]">{o.note}</p>}
            <div className="flex items-center justify-between border-t border-line pt-2">
              <a href={`tel:${o.buyer_phone}`} className="chip min-h-[44px] px-3 text-[14px]"><Picto name="telephone-receiver" size={20} />{t('orders.call')}</a>
              <span className="num text-[20px] text-income">{formatMoney(o.total, cur, locale)}</span>
            </div>
            {o.status === 'new' && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-ghost bg-sunken" onClick={() => move(o, 'rejected')}><Picto name="cross-mark" size={22} />{t('orders.reject')}</button>
                <button type="button" className="btn-primary" onClick={() => move(o, 'accepted')}><Picto name="check-mark-button" size={22} />{t('orders.accept')}</button>
              </div>
            )}
            {o.status === 'accepted' && delivering !== o.id && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-ghost bg-sunken" onClick={() => move(o, 'cancelled')}>{t('orders.cancel')}</button>
                <button type="button" className="btn-primary" onClick={() => setDelivering(o.id)}><Picto name="delivery-truck" size={22} />{t('orders.deliver')}</button>
              </div>
            )}
            {delivering === o.id && (
              <div className="flex flex-col gap-2">
                <p className="text-[15px] font-bold">{t('orders.paidQ')}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="tile min-h-[72px] text-[15px] !bg-income-soft" onClick={() => move(o, 'delivered', true)}><Picto name="dollar-banknote" size={28} />{t('common.yes')}</button>
                  <button type="button" className="tile min-h-[72px] text-[15px] !bg-harvest-soft" onClick={() => move(o, 'delivered', false)}><Picto name="hourglass-not-done" size={28} />{t('pay.unpaid')}</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </main>
    </div>
  );
}
