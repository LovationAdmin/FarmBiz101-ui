import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, LoaderCircle, Mic, Square } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { askAdvisor, cachedAdvisor, getAdvisor, type AdvisorState } from '@/lib/advisor';
import { db } from '@/lib/db';
import { shiftMonth, thisMonth } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useOnline, useOpenTxs, useStock } from '@/lib/hooks';
import { computeInsights, type Insight } from '@/lib/insights';
import { useDictation } from '@/lib/listen';
import { useForecast, weatherAlerts } from '@/lib/weather';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SpeakButton } from '@/components/SpeakButton';

const TONE = { good: 'bg-income-soft', warn: 'bg-harvest-soft', info: 'bg-sunken' } as const;

// Tips from the farm's own figures (offline, free), then questions to the
// AI advisor (online, a few a day), answers read aloud.
export default function Advisor() {
  const { t, lang, locale } = useI18n();
  const { farm } = useSession();
  const online = useOnline();
  const say = useVoiceHelp();
  const cur = farm?.currency ?? 'XOF';
  const month = thisMonth();
  const open = useOpenTxs(farm?.id) ?? [];
  const stock = useStock(farm?.id) ?? [];
  const txs = useLiveQuery(
    () => (farm ? db.txs.where('[farmId+month]').between([farm.id, shiftMonth(month, -2)], [farm.id, month], true, true).toArray() : []),
    [farm?.id, month],
  );
  const tasks = useLiveQuery(() => (farm ? db.tasks.where('farmId').equals(farm.id).filter((x) => !x.deleted).toArray() : []), [farm?.id]) ?? [];
  const forecast = useForecast(farm);
  const dayName = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'long' });
  const alerts = weatherAlerts(forecast?.days ?? [], farm?.activities ?? [], tasks, dayName);
  const insights = useMemo(
    () => (txs ? computeInsights({ txs, open, stock, month, prevMonth: shiftMonth(month, -1), tasks }) : []),
    [txs, open, stock, month, tasks],
  );

  const [state, setState] = useState<AdvisorState | null>(() => (farm ? cachedAdvisor(farm.id) : null));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mic = useDictation(lang, setQuestion, () => setError(t('say.micError')));

  useEffect(() => {
    if (farm && online) getAdvisor(farm.id).then(setState).catch(() => {});
  }, [farm, online]);

  const text = (i: Insight) => {
    const vars: Record<string, string | number> = { ...i.vars };
    for (const [k, v] of Object.entries(i.money ?? {})) vars[k] = formatMoney(v, cur, locale);
    for (const [k, v] of Object.entries(i.labels ?? {})) vars[k] = t(v).toLowerCase();
    const s = t(i.key, vars);
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  async function ask(e?: FormEvent) {
    e?.preventDefault();
    const q = question.trim();
    if (!farm || q.length < 3 || busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await askAdvisor(farm.id, q, state);
      setState(next);
      setQuestion('');
      say(next.history[0].answer);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  const canAsk = online && state?.enabled !== false && (state?.left ?? 1) > 0;
  const blocked = !online ? t('advisor.offline') : state?.enabled === false ? t('advisor.off') : state && state.left <= 0 ? t('advisor.none') : '';

  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="adinkra" title={t('advisor.title')} />
      <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 pt-2">
        <section aria-labelledby="figures">
          <h2 id="figures" className="section-title mb-3">{t('advisor.figures')}</h2>
          <ul className="flex flex-col gap-3">
            {alerts.map((a) => (
              <li key={a.id} className="card flex items-center gap-3 p-3 pr-1">
                <Link to="/weather" className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-harvest-soft"><Picto name={a.picto} size={38} /></span>
                  <span className="min-w-0 flex-1 text-[16px] font-medium leading-snug">{t(a.key, a.vars)}</span>
                </Link>
                <SpeakButton text={t(a.key, a.vars)} />
              </li>
            ))}
            {insights.map((i) => {
              const s = text(i);
              const body = (
                <>
                  <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${TONE[i.tone]}`}><Picto name={i.picto} size={38} /></span>
                  <span className="min-w-0 flex-1 text-[16px] font-medium leading-snug tabular-nums">{s}</span>
                </>
              );
              return (
                <li key={i.id} className="card flex items-center gap-3 p-3 pr-1">
                  {i.to ? (
                    <Link to={i.to} className="flex min-w-0 flex-1 items-center gap-3">{body}<ChevronRight className="icon" /></Link>
                  ) : (
                    <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
                  )}
                  <SpeakButton text={s} />
                </li>
              );
            })}
          </ul>
        </section>

        {state?.enabled !== false && <section aria-labelledby="ask" className="flex flex-col gap-3">
          <h2 id="ask" className="section-title">{t('advisor.ask')}</h2>
          {blocked ? (
            <p className="rounded-2xl border-2 border-marigold bg-harvest-soft p-4 text-[15px] font-medium">{blocked}</p>
          ) : (
            <form onSubmit={ask} className="card flex flex-col gap-3 p-4">
              <div className="flex flex-wrap gap-2">
                {(['advisor.q1', 'advisor.q2', 'advisor.q3'] as const).map((k) => (
                  <button key={k} type="button" className="chip px-3 text-left text-[14px]" onClick={() => setQuestion(t(k))}>{t(k)}</button>
                ))}
              </div>
              <textarea aria-label={t('advisor.ask')} className="field min-h-[88px] resize-none text-[17px] leading-snug" maxLength={500}
                placeholder={t('advisor.placeholder')} value={question} onChange={(e) => setQuestion(e.target.value)} />
              <div className="flex gap-2">
                {mic.available && (
                  <button type="button" onClick={mic.toggle} aria-pressed={mic.listening} aria-label={mic.listening ? t('advisor.stop') : t('advisor.listen')}
                    className={`grid h-[54px] w-[54px] shrink-0 place-items-center rounded-2xl transition-colors duration-150 ${mic.listening ? 'bg-expense text-white' : 'bg-sunken text-ink'}`}>
                    {mic.listening ? <Square className="h-5 w-5" fill="currentColor" /> : <Mic className="h-6 w-6" strokeWidth={2} />}
                  </button>
                )}
                <button className="btn-primary flex-1" disabled={!canAsk || busy || question.trim().length < 3}>
                  {busy ? <><LoaderCircle className="h-5 w-5 animate-spin" />{t('advisor.thinking')}</> : t('advisor.send')}
                </button>
              </div>
              {state && <p className="text-center text-[14px] text-muted">{t('advisor.left', { n: state.left })}</p>}
            </form>
          )}
          {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-medium text-expense">{error}</p>}
        </section>}

        {!!state?.history.length && (
          <section aria-labelledby="history">
            <h2 id="history" className="section-title mb-3">{t('advisor.history')}</h2>
            <ul className="flex flex-col gap-3">
              {state.history.map((m, i) => (
                <li key={m.created_at + i} className="card p-4">
                  <p className="text-[15px] font-bold text-muted">{m.question}</p>
                  <div className="mt-2 flex items-start gap-2">
                    <p className="min-w-0 flex-1 whitespace-pre-line text-[16px] leading-relaxed">{m.answer}</p>
                    <SpeakButton text={m.answer} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-[14px] leading-relaxed text-faint">{t('advisor.disclaimer')}</p>
      </main>
    </div>
  );
}
