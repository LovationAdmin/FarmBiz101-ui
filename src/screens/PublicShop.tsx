import { SheetSelect } from '@/components/Sheet';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { api, ApiError } from '@/lib/api';
import { COUNTRIES, flag, guessCountry, toE164 } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import type { PublicShop as Shop } from '@/lib/shop';
import { Logo } from '@/components/Logo';
import { Picto, type PictoName } from '@/components/Picto';
import { LangSelect } from '@/components/LangSelect';
import { payLink, providerName } from '@/lib/payments';
import { toast } from 'sonner';

// What buyers see from the link the farmer shares: no account, no app.
export default function PublicShop() {
  const { slug } = useParams();
  const { t, locale } = useI18n();
  const [shop, setShop] = useState<Shop | null | 'missing'>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [step, setStep] = useState<'shop' | 'form' | 'sent'>('shop');
  const [name, setName] = useState('');
  const [country, setCountry] = useState(guessCountry);
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try { setShop(await api<Shop>('GET', `/shop/${slug}`)); }
    catch (e) { setShop((e as ApiError).status === 404 ? 'missing' : null); if ((e as ApiError).status !== 404) setError(errorMessage(e, t)); }
  }
  useEffect(() => { void load(); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = useMemo(() => (shop && shop !== 'missing' ? shop.items.filter((i) => cart[i.product_id] > 0) : []), [shop, cart]);
  const total = lines.reduce((s, i) => s + i.price * cart[i.product_id], 0);
  const m = (n: number) => (shop && shop !== 'missing' ? formatMoney(n, shop.currency, locale) : '');
  const unit = (u: string) => t(`unit.${u}` as TKey);

  function setQty(id: string, q: number, max: number) {
    setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(max, Math.round(q * 1000) / 1000)) }));
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('POST', `/shop/${slug}/orders`, {
        buyer_name: name.trim(), buyer_phone: toE164(country, phone), note: note.trim(),
        items: lines.map((i) => ({ product_id: i.product_id, quantity: cart[i.product_id] })),
      });
      setStep('sent');
    } catch (err) {
      if ((err as ApiError).code === 'not_enough_stock' || (err as ApiError).code === 'product_unavailable') {
        setError(t('pub.notEnough'));
        await load();
        setStep('shop');
      } else setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  const waLink = shop && shop !== 'missing' && shop.phone
    ? `https://wa.me/${shop.phone.replace('+', '')}?text=${encodeURIComponent(t('pub.waText', { lines: lines.map((i) => `${cart[i.product_id]} ${unit(i.unit)} ${i.name}`).join(', ') || '…' }))}`
    : null;

  const howToPay = shop && shop !== 'missing' && shop.payment_accounts?.length > 0 && (
    <section className="card flex flex-col gap-2 p-4">
      <h2 className="flex items-center gap-2 text-[17px] font-extrabold"><Picto name="dollar-banknote" size={26} />{t('pub.howToPay')}</h2>
      {shop.payment_accounts.map((a, i) => {
        const link = payLink(a.provider, a.account, total, shop.name);
        return (
          <div key={i} className="flex items-center gap-3 rounded-2xl bg-sunken/60 p-2.5">
            <Picto name={a.provider === 'bank_transfer' ? 'bank' : 'mobile-phone'} size={26} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold">{providerName(a.provider)}</p>
              <p className="num break-all text-[15px]">{a.account}</p>
              {a.name && <p className="text-[14px] text-muted">{a.name}</p>}
            </div>
            {link ? (
              <a href={link} className="btn min-h-[44px] bg-brand px-3 text-[14px] text-white">{t('pub.payWith', { name: providerName(a.provider) })}</a>
            ) : (
              <button type="button" className="btn min-h-[44px] bg-surface px-3 text-[14px] shadow-card"
                onClick={async () => { try { await navigator.clipboard.writeText(a.account); toast.success(t('common.copied')); } catch { /* shown above */ } }}>
                <Picto name="clipboard" size={20} />{t('common.copy')}
              </button>
            )}
          </div>
        );
      })}
    </section>
  );

  return (
    <div className="min-h-[100dvh] pb-40">
      <header className="safe-top">
        <div className="pagne-strip pagne-kente -mx-4" aria-hidden="true" />
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 pt-3">
          <Logo className="h-8" />
          <LangSelect />
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-4">
        {shop === 'missing' && (
          <div className="card flex items-center gap-3 p-5"><Picto name="convenience-store" size={44} /><p className="text-[16px]">{t('pub.notFound')}</p></div>
        )}
        {shop && shop !== 'missing' && (
          <>
            <section className="hero-gradient flex items-center gap-3 rounded-3xl p-5 text-white">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/90"><Picto name="man-farmer" size={44} /></span>
              <div className="min-w-0">
                <h1 className="text-[22px] font-extrabold leading-tight">{shop.name}</h1>
                {shop.message && <p className="mt-1 text-[15px] text-white/90">{shop.message}</p>}
              </div>
            </section>

            {step === 'sent' ? (
              <>
              <section className="card flex flex-col items-center gap-3 p-6 text-center">
                <Picto name="check-mark-button" size={64} />
                <h2 className="text-[22px] font-extrabold">{t('pub.sent')}</h2>
                <p className="text-[16px] text-muted">{t('pub.sentHelp', { farm: shop.name })}</p>
                {waLink && <a href={waLink} className="btn w-full bg-[#25D366] text-white"><Picto name="speech-balloon" size={24} />{t('pub.whatsapp')}</a>}
              </section>
              {howToPay}
              </>
            ) : (
              <>
                {error && <p role="alert" className="alert-error">{error}</p>}
                {shop.items.length === 0 && <div className="card flex items-center gap-3 p-5"><Picto name="basket" size={40} /><p className="text-[16px] text-muted">{t('pub.empty')}</p></div>}
                <ul className="flex flex-col gap-3">
                  {shop.items.map((i) => {
                    const q = cart[i.product_id] ?? 0;
                    return (
                      <li key={i.product_id} className={`card flex items-center gap-3 p-3 ${q ? 'ring-2 ring-brand-2' : ''}`}>
                        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-soft"><Picto name={i.picto as PictoName} size={44} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[17px] font-semibold">{i.name}</p>
                          <p className="num text-[16px] text-income">{m(i.price)} <span className="text-[14px] font-semibold text-muted">{t('pub.per', { unit: unit(i.unit) })}</span></p>
                          <p className="text-[14px] text-muted">{t('pub.left', { n: i.available, unit: unit(i.unit) })}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <button type="button" onClick={() => setQty(i.product_id, q + 1, i.available)} disabled={q >= i.available}
                            className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white shadow-card active:scale-95 disabled:opacity-40" aria-label="+">
                            <Plus className="h-5 w-5" />
                          </button>
                          <span className="num text-[18px]" aria-live="polite">{q}</span>
                          <button type="button" onClick={() => setQty(i.product_id, q - 1, i.available)} disabled={q <= 0}
                            className="grid h-11 w-11 place-items-center rounded-full bg-surface shadow-card active:scale-95 disabled:opacity-40" aria-label="−">
                            <Minus className="h-5 w-5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {step === 'form' && (
                  <form onSubmit={send} className="card flex flex-col gap-4 p-4">
                    <div>
                      <label htmlFor="bname" className="label"><Picto name="bust-in-silhouette" size={24} />{t('pub.yourName')}</label>
                      <input id="bname" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
                    </div>
                    <div>
                      <label htmlFor="bphone" className="label"><Picto name="mobile-phone" size={24} />{t('pub.yourPhone')}</label>
                      <div className="flex gap-2">
                        <div className="w-[8.5rem] shrink-0"><SheetSelect id="bcountry" label={t('login.chooseCountry')} value={country.code}
                          options={COUNTRIES.map((c) => ({ value: c.code, label: `${flag(c.code)} +${c.dial}`, side: c.name }))}
                          onChange={(code) => setCountry(COUNTRIES.find((c) => c.code === code)!)} /></div>
                        <input id="bphone" type="tel" inputMode="tel" autoComplete="tel-national" className="field num min-w-0 flex-1" placeholder={country.sample} value={phone} onChange={(e) => setPhone(e.target.value)} required />
                      </div>
                    </div>
                    <input className="field" placeholder={t('pub.note')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
                    <button className="btn-primary w-full" disabled={busy || !name.trim() || phone.replace(/\D/g, '').length < 6}>{t('pub.send')}</button>
                  </form>
                )}
                {howToPay}
                <p className="pb-4 text-center text-[14px] text-muted">{t('pub.poweredBy')}</p>
              </>
            )}
          </>
        )}
      </main>

      {shop && shop !== 'missing' && step !== 'sent' && (lines.length > 0 || waLink) && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-xl flex-col gap-2 px-4 py-3">
            {lines.length > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold text-muted">{t('pub.total')}</span>
                <span className="num text-[22px] text-income">{m(total)}</span>
              </div>
            )}
            <div className="flex gap-2">
              {waLink && <a href={waLink} className="btn flex-1 bg-[#25D366] px-3 text-[15px] text-white" aria-label={t('pub.whatsapp')}><Picto name="speech-balloon" size={22} />WhatsApp</a>}
              {lines.length > 0 && step === 'shop' && (
                <button type="button" onClick={() => setStep('form')} className="btn-primary flex-[2]">{t('pub.order')}</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
