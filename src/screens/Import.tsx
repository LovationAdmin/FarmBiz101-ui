import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FileSpreadsheet, LoaderCircle, Upload } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { categoryOf, catLabel } from '@/lib/categories';
import { db } from '@/lib/db';
import { findHeader, guessMapping, readFile, ROLES, sameTx, toDrafts, type Mapping, type Sheet } from '@/lib/importer';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { newId, saveTx } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SheetSelect } from '@/components/Sheet';
import { SpeakButton } from '@/components/SpeakButton';

// Replace the old Excel file: pick it, check what was understood, import.
export default function Import() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState('');
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ added: number; dup: number } | null>(null);
  const cur = farm?.currency ?? 'XOF';

  const sheet = sheets[sheetIdx];
  const headerAt = sheet ? findHeader(sheet.rows) : 0;
  const header = sheet?.rows[headerAt] ?? [];
  const body = useMemo(() => sheet?.rows.slice(headerAt + 1) ?? [], [sheet, headerAt]);
  const result = useMemo(() => (mapping ? toDrafts(body, mapping) : { ok: [], skipped: 0 }), [body, mapping]);
  const inTotal = result.ok.filter((d) => d.kind === 'income').reduce((s, d) => s + d.amount, 0);
  const outTotal = result.ok.filter((d) => d.kind === 'expense').reduce((s, d) => s + d.amount, 0);
  const span = result.ok.length ? [result.ok.reduce((a, d) => (d.occurredOn < a ? d.occurredOn : a), '9999'), result.ok.reduce((a, d) => (d.occurredOn > a ? d.occurredOn : a), '')] : null;
  const date = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const colName = (i: number) => (header[i] != null && String(header[i]).trim() ? String(header[i]).trim() : `${t('imp.column')} ${String.fromCharCode(65 + i)}`);

  function openSheet(list: Sheet[], i: number) {
    setSheetIdx(i);
    const s = list[i];
    const h = findHeader(s.rows);
    setMapping(guessMapping(s.rows[h] ?? [], s.rows.slice(h + 1)));
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    setError(''); setBusy(true); setDone(null);
    try {
      const list = await readFile(f);
      if (!list.length) throw new Error('empty');
      setFile(f.name); setSheets(list);
      // Start on the sheet that holds the most lines.
      const best = list.reduce((b, s, i) => (s.rows.length > list[b].rows.length ? i : b), 0);
      openSheet(list, best);
    } catch {
      setError(t('imp.unreadable'));
    } finally { setBusy(false); }
  }

  async function run() {
    if (!farm || !result.ok.length) return;
    setBusy(true);
    const months = [...new Set(result.ok.map((d) => d.occurredOn.slice(0, 7)))];
    const existing = (await Promise.all(months.map((m) => db.txs.where('[farmId+month]').equals([farm.id, m]).filter((x) => !x.deleted).toArray()))).flat();
    let added = 0, dup = 0;
    for (const d of result.ok) {
      if (existing.some((x) => sameTx(x, d))) { dup++; continue; }
      await saveTx({
        id: newId(), farmId: farm.id, kind: d.kind, amount: d.amount, category: d.category, note: d.note, occurredOn: d.occurredOn,
        activity: '', quantity: null, unit: '', unitPrice: null, paymentMethod: 'cash', party: '', open: 0, paidOn: null,
        productId: '', projectId: '', provider: '', installments: [],
      });
      added++;
    }
    setBusy(false);
    setDone({ added, dup });
  }

  if (done) {
    return (
      <div className="flex min-h-[100dvh] flex-col">
        <ScreenHeader title={t('imp.title')} back="/accounts" />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <span className="pop grid h-24 w-24 place-items-center rounded-full bg-income text-white"><Check className="h-12 w-12" strokeWidth={3} /></span>
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em]">{t('imp.doneTitle', { n: done.added })}</h1>
          {done.dup > 0 && <p className="text-[16px] text-muted">{t('imp.dup', { n: done.dup })}</p>}
          <button className="btn-primary mt-4 w-full" onClick={() => navigate('/accounts')}>{t('imp.seeBooks')}</button>
        </main>
      </div>
    );
  }

  return (
    <div className="pb-[140px]">
      <ScreenHeader title={t('imp.title')} back="/accounts" />
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-3">
        <input ref={input} type="file" hidden accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />

        {!sheet ? (
          <>
            <section className="card flex flex-col items-center gap-3 p-6 text-center">
              <div className="flex items-end gap-1" aria-hidden="true"><Picto name="clipboard" size={56} /><Picto name="inbox-tray" size={40} /><Picto name="mobile-phone" size={52} /></div>
              <div className="flex items-center gap-1">
                <h1 className="text-[22px] font-extrabold leading-tight">{t('imp.lead')}</h1>
                <SpeakButton text={`${t('imp.lead')}. ${t('imp.how')}`} />
              </div>
              <p className="max-w-[34ch] text-[15px] text-muted">{t('imp.how')}</p>
            </section>
            <button className="btn-primary h-16 w-full text-[19px]" onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <LoaderCircle className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" strokeWidth={2.5} />}{t('imp.pick')}
            </button>
            <ul className="flex flex-col gap-2 text-[15px] font-semibold">
              {(['imp.tip1', 'imp.tip2', 'imp.tip3'] as TKey[]).map((k) => (
                <li key={k} className="flex items-start gap-3 rounded-2xl bg-surface p-3 shadow-card"><Check className="mt-0.5 h-5 w-5 shrink-0 text-income" strokeWidth={3} />{t(k)}</li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <button type="button" onClick={() => input.current?.click()} className="card flex min-h-[64px] items-center gap-3 px-4 text-left active:scale-[0.99]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-income-soft"><FileSpreadsheet className="h-6 w-6 text-income" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-bold">{file}</span><span className="block text-[14px] text-muted">{t('imp.other')}</span></span>
            </button>

            {sheets.length > 1 && (
              <div>
                <span className="label">{t('imp.sheet')}</span>
                <SheetSelect id="sheet" label={t('imp.sheet')} value={String(sheetIdx)} options={sheets.map((s, i) => ({ value: String(i), label: s.name, side: t('imp.lines', { n: s.rows.length }) }))}
                  onChange={(v) => openSheet(sheets, Number(v))} />
              </div>
            )}

            <section className="card p-5">
              <p className="text-[15px] font-bold text-muted">{t('imp.found')}</p>
              <p className="num mt-1 text-[34px] leading-none">{t('imp.ops', { n: result.ok.length })}</p>
              {span && <p className="mt-2 text-[15px] font-semibold">{date(span[0])} → {date(span[1])}</p>}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <p className="rounded-2xl bg-income-soft p-3"><span className="block text-[13px] font-bold text-income">{t('acc.totalIn')}</span><span className="num text-[17px]">{formatMoney(inTotal, cur, locale)}</span></p>
                <p className="rounded-2xl bg-expense-soft p-3"><span className="block text-[13px] font-bold text-expense">{t('acc.totalOut')}</span><span className="num text-[17px]">{formatMoney(outTotal, cur, locale)}</span></p>
              </div>
              {result.skipped > 0 && <p className="alert-warn mt-3 text-[14px]">{t('imp.skipped', { n: result.skipped })}</p>}
            </section>

            {mapping && (
              <section>
                <h2 className="section-title mb-1">{t('imp.columns')}</h2>
                <p className="mb-3 text-[14px] text-muted">{t('imp.columnsHint')}</p>
                <div className="list">
                  {ROLES.map((r) => (
                    <div key={r} className="flex items-center gap-3 px-4 py-2">
                      <span className="w-[42%] shrink-0 text-[15px] font-bold">{t(`imp.role.${r}` as TKey)}</span>
                      <div className="min-w-0 flex-1">
                        <SheetSelect id={`map-${r}`} label={t(`imp.role.${r}` as TKey)} value={String(mapping[r])}
                          options={[{ value: '-1', label: '—' }, ...header.map((_, i) => ({ value: String(i), label: colName(i) }))]}
                          onChange={(v) => setMapping({ ...mapping, [r]: Number(v) })} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {result.ok.length > 0 && (
              <section>
                <h2 className="section-title mb-3">{t('imp.preview')}</h2>
                <ul className="list">
                  {result.ok.slice(0, 6).map((d, i) => (
                    <li key={i} className="flex min-h-[64px] items-center gap-3 px-4 py-2">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-sunken"><Picto name={categoryOf(d.category, d.kind).picto} size={28} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold">{d.note || t(catLabel(d.category))}</span>
                        <span className="block truncate text-[13px] text-muted">{date(d.occurredOn)} · {t(catLabel(d.category))}</span>
                      </span>
                      <span className={`num shrink-0 text-[15px] ${d.kind === 'income' ? 'text-income' : 'text-expense'}`}>{formatMoney(d.kind === 'income' ? d.amount : -d.amount, cur, locale, { sign: true })}</span>
                    </li>
                  ))}
                </ul>
                {result.ok.length > 6 && <p className="mt-2 text-center text-[14px] text-muted">{t('imp.more', { n: result.ok.length - 6 })}</p>}
              </section>
            )}
          </>
        )}
        {error && <p role="alert" className="alert-error">{error}</p>}
      </main>

      {sheet && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t-2 border-line/[0.08] bg-surface/95 px-4 pb-3 pt-3 backdrop-blur">
          <button className="btn-primary mx-auto flex h-16 w-full max-w-xl text-[19px]" onClick={run} disabled={busy || !result.ok.length}>
            {busy ? <LoaderCircle className="h-6 w-6 animate-spin" /> : <Check className="h-6 w-6" strokeWidth={3} />}{t('imp.go', { n: result.ok.length })}
          </button>
        </div>
      )}
    </div>
  );
}
