import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { errorMessage } from '@/lib/errors';
import { useOnline } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { shareText } from '@/lib/share';
import { getShop, putShop, shopUrl, type ShopSettings } from '@/lib/shop';
import { Picto } from './Picto';

// « My shop »: open it, then send its link to customers.
export function ShopCard({ itemsForSale }: { itemsForSale: number }) {
  const { t } = useI18n();
  const { farm } = useSession();
  const online = useOnline();
  const [s, setS] = useState<ShopSettings | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!farm || !online) return;
    getShop(farm.id).then((x) => { setS(x); setMessage(x.message); }).catch(() => {});
  }, [farm, online]);

  async function save(next: Partial<Omit<ShopSettings, 'slug'>>) {
    if (!farm || !s) return;
    setBusy(true);
    try {
      const r = await putShop(farm.id, { open: s.open, show_phone: s.show_phone, message, ...next });
      setS(r);
    } catch (e) {
      toast.error(errorMessage(e, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <Picto name="convenience-store" size={32} />
        <h2 className="flex-1 text-[18px] font-extrabold">{t('shop.title')}</h2>
        <Link to="/orders" className="chip min-h-[40px] px-3 text-[14px]"><Picto name="receipt" size={20} />{t('orders.title')}</Link>
      </div>
      <p className="text-[14px] text-muted">{t('shop.help')}</p>
      {!online || !s ? (
        <p className="flex items-center gap-2 rounded-2xl bg-harvest-soft p-3 text-[14px]"><Picto name="cloud" size={22} />{t('shop.needNetwork')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} className="tile min-h-[64px] text-[15px]" aria-pressed={s.open} onClick={() => save({ open: true })}>
              <Picto name="convenience-store" size={26} />{t('shop.open')}
            </button>
            <button type="button" disabled={busy} className="tile min-h-[64px] text-[15px]" aria-pressed={!s.open} onClick={() => save({ open: false })}>
              <Picto name="locked" size={26} />{t('shop.closed')}
            </button>
          </div>
          {s.open && s.slug && (
            <>
              {itemsForSale === 0 && <p className="rounded-2xl bg-harvest-soft p-3 text-[14px]">{t('shop.nothing')}</p>}
              <p className="num break-all rounded-2xl bg-sunken p-3 text-[14px]">{shopUrl(s.slug)}</p>
              <button type="button" className="btn w-full bg-[#25D366] text-white" onClick={() => shareText(t('shop.shareText', { url: shopUrl(s.slug) }))}>
                <Picto name="speech-balloon" size={24} />{t('shop.share')}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-ghost bg-sunken text-[15px]"
                  onClick={async () => { try { await navigator.clipboard.writeText(shopUrl(s.slug)); toast.success(t('shop.copied')); } catch { /* the link stays visible */ } }}>
                  <Picto name="link" size={22} />{t('shop.copy')}
                </button>
                <a href={`/b/${s.slug}`} target="_blank" rel="noopener" className="btn-ghost bg-sunken text-[15px]"><Picto name="eye" size={22} />{t('shop.see')}</a>
              </div>
              <label className="flex items-center justify-between gap-3 text-[15px] font-semibold">
                <span className="flex items-center gap-2"><Picto name="telephone-receiver" size={22} />{t('shop.showPhone')}</span>
                <input type="checkbox" className="h-6 w-6 accent-[rgb(var(--brand))]" checked={s.show_phone} onChange={(e) => save({ show_phone: e.target.checked })} />
              </label>
              <div>
                <label htmlFor="smsg" className="mb-1 block text-[15px] font-semibold">{t('shop.message')}</label>
                <input id="smsg" className="field" placeholder={t('shop.messagePh')} value={message} maxLength={300}
                  onChange={(e) => setMessage(e.target.value)} onBlur={() => message !== s.message && save({})} />
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
