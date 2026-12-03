import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FileSpreadsheet, LoaderCircle } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { db } from '@/lib/db';
import { exportWorkbook, monthlyTable, periodMonths, PERIODS, type Line, type Period } from '@/lib/accounts';
import { useOnline } from '@/lib/hooks';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { hasPulled, pullMonth } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { Balance } from '@/components/Balance';
import { ExpenseBreakdown } from '@/components/ExpenseBreakdown';
import { shiftMonth } from '@/lib/dates';

// The farm's books over any period: what a farmer used to keep in Excel.
export default function Accounts() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const online = useOnline();
  const [period, setPeriod] = useState<Period>(() => { try { return (localStorage.getItem('fb.period') as Period) || 'm12'; } catch { return 'm12'; } });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const months = useMemo(() => periodMonths(period), [period]);
  // The period just before, as long: to say what went up or down.
  const prevMonths = useMemo(() => months.map((m) => shiftMonth(m, -months.length)), [months]);
  const cur = farm?.currency ?? 'XOF';
  const fid = farm?.id;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { try { localStorage.setItem('fb.period', period); } catch {} }, [period]);

  // Months never opened on this phone come from the server first.
  useEffect(() => {
    if (!fid || !online) return;
    const missing = [...months, ...prevMonths].filter((m) => !hasPulled(fid, m));
    if (!missing.length) return;
    let alive = true;
    setLoading(true);
    (async () => { for (const m of missing) await pullMonth(fid, m).catch(() => {}); })().finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [fid, months, prevMonths, online]);

  const txs = useLiveQuery(
    () => (fid ? db.txs.where('[farmId+month]').between([fid, months[0]], [fid, months[months.length - 1]], true, true).filter((x) => !x.deleted).toArray() : []),
    [fid, months[0], months[months.length - 1]],
  );
  const prev = useLiveQuery(
    () => (fid ? db.txs.where('[farmId+month]').between([fid, prevMonths[0]], [fid, prevMonths[prevMonths.length - 1]], true, true).filter((x) => !x.deleted).toArray() : []),
    [fid, prevMonths[0], prevMonths[prevMonths.length - 1]],
  );
  const tab = useMemo(() => monthlyTable(txs ?? [], months), [txs, months]);
  // Open the table on the latest months, like the end of the spreadsheet.
  const hasRows = !!txs?.length;
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth; }, [months, hasRows]);
  const short = (m: string) => {
    const [y, mo] = m.split('-').map(Number);
    const s = new Date(y, mo - 1, 1).toLocaleDateString(locale, { month: 'short' }).replace('.', '');
    return months.length > 1 && (mo === 1 || m === months[0]) ? `${s} ${String(y).slice(2)}` : s;
  };
  const money = (n: number, sign = false) => formatMoney(n, cur, locale, { sign });
  const nb = (n: number) => (n ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n) : '–');
  const max = Math.max(1, ...tab.inc, ...tab.exp);
  const { income, expense, net } = tab.totals;

  async function download() {
    if (!txs) return;
    setBusy(true);
    try {
      await exportWorkbook({ txs, months, farm: farm?.name ?? 'ferme', currency: cur, locale, t: (k) => t(k), monthShort: short });
    } finally { setBusy(false); }
  }

  const Row = ({ label, values, total, tone = '', strong = false }: { label: string; values: number[]; total: number; tone?: string; strong?: boolean }) => (
    <tr className={strong ? 'font-extrabold' : ''}>
      <th scope="row" className={`sticky left-0 z-[1] max-w-[9.5rem] truncate bg-surface py-2.5 pl-4 pr-3 text-left text-[14px] ${strong ? 'font-extrabold' : 'font-semibold'}`}>{label}</th>
      {values.map((v, i) => <td key={i} className={`num whitespace-nowrap px-2.5 py-2.5 text-right text-[14px] ${v < 0 ? 'text-expense' : tone}`}>{nb(v)}</td>)}
      <td className={`num whitespace-nowrap bg-sunken/60 px-3 py-2.5 text-right text-[14px] ${total < 0 ? 'text-expense' : tone}`}>{nb(total)}</td>
    </tr>
  );
  const lines = (ls: Line[], tone: string) => ls.map((l) => <Row key={l.key} label={t(l.label)} values={l.byMonth} total={l.total} tone={tone} />);
  const Band = ({ label, tone }: { label: string; tone: string }) => (
    <tr><th colSpan={months.length + 2} scope="colgroup" className="py-2 text-left"><span className={`sticky left-0 inline-block pl-4 text-[12px] font-extrabold uppercase tracking-wide ${tone}`}>{label}</span></th></tr>
  );

  return (
    <div className="pb-[110px]">
      <header className="safe-top">
        <div className="pagne-strip pagne-adinkra" aria-hidden="true" />
        <div className="mx-auto flex min-h-[64px] max-w-xl items-center gap-3 px-4 pt-2">
          <h1 className="min-w-0 flex-1 truncate text-[26px] font-extrabold tracking-[-0.02em]">{t('acc.title')}</h1>
          <button type="button" onClick={download} disabled={busy || !txs?.length}
            className="flex h-12 items-center gap-2 rounded-full bg-income px-4 text-[15px] font-extrabold text-white shadow-lift active:scale-95 disabled:bg-sunken disabled:text-muted disabled:shadow-none">
            {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <FileSpreadsheet className="h-5 w-5" strokeWidth={2.5} />}Excel
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-5 pt-3">
        <div className="-mb-1 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="radiogroup" aria-label={t('acc.period')}>
          {PERIODS.map((p) => (
            <button key={p} type="button" role="radio" aria-checked={period === p} aria-pressed={period === p} onClick={() => setPeriod(p)} className="chip shrink-0 whitespace-nowrap">
              {t(`acc.p.${p}` as TKey)}
            </button>
          ))}
        </div>

        <section className="card relative mx-4 p-5">
          <div className="absolute right-2 top-2">
            <SpeakButton text={`${t(`acc.p.${period}` as TKey)}. ${t('acc.totalIn')} ${money(income)}. ${t('acc.totalOut')} ${money(expense)}. ${t('acc.result')} ${money(net)}`} />
          </div>
          <p className="text-[15px] font-bold text-muted">{t('acc.result')}</p>
          <p className={`num mt-1 text-[38px] leading-none ${net < 0 ? 'text-expense' : 'text-ink'}`}>{money(net, true)}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <p className="rounded-2xl bg-income-soft p-3"><span className="block text-[13px] font-bold text-income">{t('acc.totalIn')}</span><span className="num text-[18px]">{money(income)}</span></p>
            <p className="rounded-2xl bg-expense-soft p-3"><span className="block text-[13px] font-bold text-expense">{t('acc.totalOut')}</span><span className="num text-[18px]">{money(expense)}</span></p>
          </div>
          {months.length > 1 && (
            <div className="mt-5 flex h-28 items-end gap-1" aria-hidden="true">
              {months.map((m, i) => (
                <div key={m} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div className="flex h-24 w-full items-end justify-center gap-[2px]">
                    <span className="w-1/2 max-w-[10px] rounded-t-[4px] bg-income" style={{ height: `${(tab.inc[i] / max) * 100}%` }} />
                    <span className="w-1/2 max-w-[10px] rounded-t-[4px] bg-expense" style={{ height: `${(tab.exp[i] / max) * 100}%` }} />
                  </div>
                  <span className="truncate text-[10px] font-bold text-muted">{short(m).split(' ')[0].slice(0, 3)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {loading && <p className="flex items-center gap-2 px-4 text-[15px] text-muted"><LoaderCircle className="h-5 w-5 animate-spin" />{t('history.loading')}</p>}

        <section aria-labelledby="tbl" className="px-4">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 id="tbl" className="section-title">{t('acc.table')}</h2>
            <span className="text-[13px] font-bold text-muted">{cur}</span>
          </div>
          {txs && txs.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 p-6 text-center">
              <Picto name="clipboard" size={56} />
              <p className="max-w-[30ch] text-[15px] text-muted">{t('acc.empty')}</p>
              <Link to="/accounts/import" className="btn-primary mt-1">{t('imp.entry')}</Link>
            </div>
          ) : (
            <div ref={scroller} className="card overflow-x-auto overscroll-x-contain">
              <table className="w-max min-w-full border-collapse">
                <thead>
                  <tr className="border-b-2 border-line/[0.08]">
                    <th scope="col" className="sticky left-0 z-[1] bg-surface py-3 pl-4 pr-3 text-left text-[13px] font-bold text-muted">{t('acc.category')}</th>
                    {months.map((m) => <th key={m} scope="col" className="whitespace-nowrap px-2.5 py-3 text-right text-[13px] font-extrabold capitalize">{short(m)}</th>)}
                    <th scope="col" className="bg-sunken/60 px-3 py-3 text-right text-[13px] font-extrabold">{t('acc.total')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/[0.06]">
                  <Band label={t('acc.in')} tone="text-income" />
                  {lines(tab.income, '')}
                  <Row label={t('acc.totalIn')} values={tab.inc} total={income} tone="text-income" strong />
                  <Band label={t('acc.out')} tone="text-expense" />
                  {lines(tab.expense, '')}
                  <Row label={t('acc.totalOut')} values={tab.exp} total={expense} tone="text-expense" strong />
                  <Row label={t('acc.result')} values={tab.net} total={net} strong />
                  {months.length > 1 && <Row label={t('acc.cumul')} values={tab.cumul} total={net} strong />}
                </tbody>
              </table>
            </div>
          )}
          {months.length > 3 && <p className="mt-2 text-[13px] text-muted">{t('acc.scroll')}</p>}
        </section>

        <ExpenseBreakdown txs={txs ?? []} prev={prev ?? []} hasPrev={!!prev?.length} />

        <h2 className="section-title -mb-2 px-4 pt-2">{t('bal.title')}</h2>
        <Balance txs={txs ?? []} months={months} />

        <div className="flex flex-col gap-3 px-4">
          <Link to="/history" className="card flex min-h-[68px] items-center gap-3 px-4 active:scale-[0.99]">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name="clipboard" size={32} /></span>
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">{t('acc.journal')}</span><span className="block text-[14px] text-muted">{t('acc.journalHint')}</span></span>
            <ChevronRight className="icon" />
          </Link>
          <Link to="/accounts/import" className="card flex min-h-[68px] items-center gap-3 px-4 active:scale-[0.99]">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-income-soft"><Picto name="inbox-tray" size={32} /></span>
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">{t('imp.entry')}</span><span className="block text-[14px] text-muted">{t('imp.entryHint')}</span></span>
            <ChevronRight className="icon" />
          </Link>
          <button type="button" onClick={download} disabled={busy || !txs?.length} className="btn-quiet w-full">
            <Picto name="bar-chart" size={26} />{t('acc.export')}
          </button>
          <p className="text-center text-[13px] text-muted">{t('acc.exportHint')}</p>
        </div>
      </main>
    </div>
  );
}
