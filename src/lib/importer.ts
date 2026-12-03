import type { Kind } from './categories';
import type { Tx } from './db';
import { isoDay } from './dates';

// Bring a farmer's own spreadsheet into FarmBiz: read it, guess the columns,
// turn each line into a sale or an expense.

export type Cell = string | number | boolean | Date | null;
export type Sheet = { name: string; rows: Cell[][] };
export type Role = 'date' | 'label' | 'category' | 'amount' | 'income' | 'expense';
export const ROLES: Role[] = ['date', 'label', 'category', 'amount', 'income', 'expense'];
export type Mapping = Record<Role, number>; // column index, -1 = none

export async function readFile(file: File): Promise<Sheet[]> {
  if (/\.(csv|txt)$/i.test(file.name) || file.type === 'text/csv') {
    return [{ name: file.name.replace(/\.\w+$/, ''), rows: parseCsv(await file.text()) }];
  }
  const { default: readXlsxFile } = await import('read-excel-file/browser');
  const sheets = await readXlsxFile(file);
  return sheets.map((s) => ({ name: s.sheet, rows: s.data as Cell[][] })).filter((s) => s.rows.some((r) => r.some((c) => c != null && c !== '')));
}

export function parseCsv(text: string): Cell[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].reduce((best, s) => (first.split(s).length > first.split(best).length ? s : best), ',');
  const rows: Cell[][] = [];
  let row: Cell[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => (typeof c === 'string' && c.trim() === '' ? null : c)));
}

const norm = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

const HEAD: Record<Role, RegExp> = {
  date: /\b(date|jour|day|fecha|data|le)\b/,
  label: /libelle|description|detail|objet|note|label|concept|motif|article|designation|produit|operation|commentaire|descricao/,
  category: /categor|rubrique|poste|nature|type|compte/,
  amount: /montant|amount|somme|valeur|monto|valor|total|prix|cfa|fcfa|xof|eur/,
  income: /entree|recette|vente|gain|credit|income|revenu|ingreso|receita|encaisse|in\b/,
  expense: /sortie|depense|achat|debit|expense|cout|gasto|despesa|decaisse|out\b|charge/,
};

// The header is the first line with several words followed by a line holding a number.
export function findHeader(rows: Cell[][]): number {
  for (let i = 0; i < Math.min(rows.length - 1, 20); i++) {
    const words = rows[i].filter((c) => typeof c === 'string' && /[a-z]/i.test(c)).length;
    const next = rows.slice(i + 1, i + 4).some((r) => r.some((c) => typeof c === 'number' || c instanceof Date || (typeof c === 'string' && /\d/.test(c))));
    if (words >= 2 && next) return i;
  }
  return 0;
}

export function guessMapping(header: Cell[], body: Cell[][]): Mapping {
  const m: Mapping = { date: -1, label: -1, category: -1, amount: -1, income: -1, expense: -1 };
  const used = new Set<number>();
  const names = header.map(norm);
  // Income/expense columns first: "Entrées" must not be taken for an amount.
  for (const role of ['date', 'income', 'expense', 'category', 'label', 'amount'] as Role[]) {
    const i = names.findIndex((n, k) => !used.has(k) && n && HEAD[role].test(n));
    if (i >= 0) { m[role] = i; used.add(i); }
  }
  if (m.income >= 0 && m.expense >= 0) m.amount = -1;
  // Nothing named: look at the values.
  const sample = body.slice(0, 30);
  const col = (k: number) => sample.map((r) => r[k]).filter((c) => c != null && c !== '');
  if (m.date < 0) m.date = header.findIndex((_, k) => !used.has(k) && col(k).length > 0 && col(k).every((c) => parseDate(c) != null));
  if (m.amount < 0 && (m.income < 0 || m.expense < 0)) {
    const k = header.findIndex((_, k) => !used.has(k) && k !== m.date && col(k).length > 0 && col(k).every((c) => parseAmount(c) != null));
    if (k >= 0) { m.amount = k; used.add(k); }
  }
  if (m.label < 0) m.label = header.findIndex((_, k) => !used.has(k) && k !== m.date && col(k).some((c) => typeof c === 'string' && /[a-z]{3}/i.test(c)));
  return m;
}

export function parseDate(c: Cell): string | null {
  if (c instanceof Date && !isNaN(+c)) return isoDay(new Date(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate()));
  if (typeof c === 'number' && c > 20000 && c < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(c) * 864e5); return isoDay(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); } // Excel serial
  if (typeof c !== 'string') return null;
  const s = c.trim();
  let y: number, mo: number, d: number;
  let r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (r) [y, mo, d] = [+r[1], +r[2], +r[3]];
  else if ((r = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) {
    [d, mo, y] = [+r[1], +r[2], +r[3]];
    if (y < 100) y += 2000;
    if (mo > 12 && d <= 12) [d, mo] = [mo, d]; // written month first
  } else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseAmount(c: Cell): number | null {
  if (typeof c === 'number') return isFinite(c) ? c : null;
  if (typeof c !== 'string') return null;
  let s = c.replace(/[^\d,.\-()]/g, '');
  if (!/\d/.test(s)) return null;
  const neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /^\s*-/.test(c);
  s = s.replace(/[()\-]/g, '');
  // "1.234,50" / "1,234.50" / "25 000" / "25.000"
  const lastSep = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  if (lastSep >= 0 && s.length - lastSep - 1 !== 3) s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
  else s = s.replace(/[.,]/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : neg ? -n : n;
}

// Words a farmer writes, the category they mean.
const WORDS: [RegExp, string][] = [
  [/semence|graine|plant|seed|semilla|semente/, 'seeds'],
  [/engrais|npk|uree|fumier|compost|fertili|abono|adubo/, 'fertilizer'],
  [/pesticide|herbicide|insecticide|fongicide|traitement|phyto/, 'pesticide'],
  [/aliment|provende|son de|tourteau|feed|pienso|racao|mais pour/, 'feed'],
  [/veto|veterin|vaccin|medicament|vaccine/, 'veterinary'],
  [/main.d.oeuvre|ouvrier|salaire|journalier|paie|labou?r|worker|wage|salario|mao de obra/, 'labor'],
  [/carburant|essence|gasoil|gazole|diesel|fuel|gasolina|combustivel/, 'fuel'],
  [/outil|materiel|equipement|machine|pompe|tool|equipo|ferramenta/, 'equipment'],
  [/transport|taxi|camion|livraison|frete|flete/, 'transport'],
  [/eau|irrigation|forage|water|agua|riego/, 'water'],
  [/location|loyer|terre|terrain|rent|alquiler|aluguel/, 'land'],
  [/oeuf|lait|miel|fromage|egg|milk|honey|huevo|leche|ovo|leite/, 'animal_products'],
  [/vente.*(poulet|boeuf|mouton|chevre|porc|betail|animal|tete)|poulet|mouton|chevre|bovin|livestock|ganado/, 'livestock_sale'],
  [/subvention|aide|don|projet ong|grant|subsidy|subsidio/, 'support'],
  [/prestation|service|travaux pour|labour pour/, 'service'],
  [/vente|recolte|mais|mil|riz|arachide|oignon|tomate|manioc|igname|cafe|cacao|sale|harvest|venta|cosecha|colheita/, 'crop_sale'],
];
const INCOME_IDS = new Set(['crop_sale', 'livestock_sale', 'animal_products', 'service', 'support']);

export function guessCategory(text: string, kind: Kind | null): { category: string; kind: Kind } {
  const n = norm(text);
  for (const [re, id] of WORDS) {
    if (!re.test(n)) continue;
    const k: Kind = INCOME_IDS.has(id) ? 'income' : 'expense';
    if (kind && k !== kind) continue;
    return { category: id, kind: k };
  }
  const k = kind ?? (/vente|recette|recu|gain|entree|income|venta|receita/.test(n) ? 'income' : 'expense');
  return { category: k === 'income' ? 'other_income' : 'other_expense', kind: k };
}

export type Draft = { occurredOn: string; amount: number; kind: Kind; category: string; note: string };

export function toDrafts(body: Cell[][], m: Mapping) {
  const ok: Draft[] = [];
  let skipped = 0;
  for (const r of body) {
    if (!r.some((c) => c != null && c !== '')) continue;
    const day = m.date >= 0 ? parseDate(r[m.date]) : null;
    let kind: Kind | null = null, amount: number | null = null;
    if (m.income >= 0 || m.expense >= 0) {
      const a = m.income >= 0 ? parseAmount(r[m.income]) : null;
      const b = m.expense >= 0 ? parseAmount(r[m.expense]) : null;
      if (a) { kind = 'income'; amount = Math.abs(a); } else if (b) { kind = 'expense'; amount = Math.abs(b); }
    }
    if (amount == null && m.amount >= 0) {
      const v = parseAmount(r[m.amount]);
      if (v) { amount = Math.abs(v); if (v < 0) kind = 'expense'; }
    }
    const label = m.label >= 0 && r[m.label] != null ? String(r[m.label]).trim() : '';
    const catText = m.category >= 0 && r[m.category] != null ? String(r[m.category]) : '';
    if (!day || !amount) { skipped++; continue; }
    const g = guessCategory(`${catText} ${label}`, kind);
    ok.push({ occurredOn: day, amount: Math.round(amount * 100) / 100, kind: g.kind, category: g.category, note: label || catText.trim() });
  }
  return { ok, skipped };
}

export const sameTx = (a: Pick<Tx, 'occurredOn' | 'amount' | 'kind' | 'note'>, b: Draft) =>
  a.occurredOn === b.occurredOn && a.amount === b.amount && a.kind === b.kind && norm(a.note) === norm(b.note);
