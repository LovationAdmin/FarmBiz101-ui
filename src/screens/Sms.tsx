import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useSession } from '@/lib/session';
import { looksLikeMobileMoney, parseSms } from '@/lib/sms';
import { providerFromName } from '@/lib/payments';
import { ScreenHeader } from '@/components/ScreenHeader';
import { DraftPreview } from '@/components/DraftPreview';

// A mobile money SMS shared to FarmBiz (Android « Share » menu) or pasted.
export default function Sms() {
  const { t } = useI18n();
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
      <ScreenHeader motif="bogolan" title={t('sms.title')} back="/" />
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        <p className="text-[15px] leading-relaxed text-muted">{t('sms.how')}</p>
        {'clipboard' in navigator && 'readText' in navigator.clipboard && (
          <button type="button" onClick={paste} className="btn-primary w-full">{t('sms.paste')}</button>
        )}
        <textarea
          aria-label={t('sms.title')}
          className="field min-h-[120px] resize-none text-[15px] leading-snug"
          placeholder={t('sms.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {!isMoney && <p className="rounded-2xl bg-harvest-soft p-3 text-[15px] ">{t('sms.notMoney')}</p>}
        {parsed && isMoney && (
          <DraftPreview parsed={parsed} providerId={providerFromName(parsed.provider)} note={[parsed.provider, parsed.reference].filter(Boolean).join(' · ')} />
        )}
      </main>
    </div>
  );
}
