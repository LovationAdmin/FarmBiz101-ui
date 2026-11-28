import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/lib/session';
import { looksLikeMobileMoney, parseSms } from '@/lib/sms';
import { providerFromName } from '@/lib/payments';
import { Picto } from '@/components/Picto';
import { DraftPreview } from '@/components/DraftPreview';

// A mobile money SMS shared to FarmBiz (Android « Share » menu) or pasted.
export default function Sms() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { farm } = useSession();
  const [text, setText] = useState(() => [params.get('text'), params.get('title')].filter(Boolean).join(' ').trim());
  const parsed = useMemo(() => (text.trim() ? parseSms(text, farm?.activities ?? []) : null), [text, farm]);
  const isMoney = text.trim() ? looksLikeMobileMoney(text) : true;

  async function paste() {
    try { setText(await navigator.clipboard.readText()); } catch { /* the field stays editable */ }
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
          <button onClick={() => navigate('/')} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" />
          </button>
          <Picto name="mobile-phone" size={30} />
          <h1 className="flex-1 text-[20px] font-extrabold">{t('sms.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        <div className="card flex items-start gap-3 p-4">
          <Picto name="speech-balloon" size={36} />
          <p className="text-[15px] leading-relaxed">{t('sms.how')}</p>
        </div>
        {'clipboard' in navigator && 'readText' in navigator.clipboard && (
          <button type="button" onClick={paste} className="btn-primary w-full"><Picto name="clipboard" size={26} />{t('sms.paste')}</button>
        )}
        <textarea
          aria-label={t('sms.title')}
          className="field min-h-[120px] resize-none text-[15px] leading-snug"
          placeholder={t('sms.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {!isMoney && <p className="rounded-2xl bg-harvest-soft p-3 text-[15px] font-semibold">{t('sms.notMoney')}</p>}
        {parsed && isMoney && (
          <DraftPreview parsed={parsed} providerId={providerFromName(parsed.provider)} note={[parsed.provider, parsed.reference].filter(Boolean).join(' · ')} />
        )}
      </main>
    </div>
  );
}
