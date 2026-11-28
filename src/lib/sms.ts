// Reads a mobile money confirmation SMS (Orange Money, Wave, M-Pesa, MTN
// MoMo, Airtel Money, Moov…) shared to FarmBiz, and turns it into an entry
// draft: money in or out, amount, who, the operator's reference and the date.
import { parseAmount } from './money';
import { parseEntry, type ParsedEntry } from './parse';

export type SmsEntry = ParsedEntry & { provider?: string; reference?: string; date?: string };

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PROVIDERS: [RegExp, string][] = [
  [/orange money|\bom\b/, 'Orange Money'],
  [/\bwave\b/, 'Wave'],
  [/m-?pesa/, 'M-Pesa'],
  [/\bmtn\b|momo|y'ello/, 'MTN MoMo'],
  [/airtel/, 'Airtel Money'],
  [/\bmoov\b|flooz/, 'Moov Money'],
  [/t-?money/, 'T-Money'],
  [/free money/, 'Free Money'],
  [/vodafone cash|telecel cash/, 'Telecel Cash'],
  [/ecocash/, 'EcoCash'],
];

const IN = /(vous avez recu|avez recu|recu un|recu de|you have received|received|has been credited|credited with|credite|depot de|cash in|recibiste|has recibido|recebeu|voce recebeu|recebido)/;
const OUT = /(vous avez envoye|envoye|envoi de|sent to|you have sent|paid to|payment (made|of)|paiement|retrait|withdraw|transfert .{0,40}(effectue|vers)|achat|debite|debited|enviaste|pagaste|enviou|pagou|voce enviou|cash out)/;

const CUR = '(?:fcfa|f\\s?cfa|cfa|xof|xaf|gnf|cdf|ksh|kes|ugx|tzs|rwf|zmw|mwk|ghs|ghc|ngn|₦|n|usd|us\\$|\\$|inr|rs\\.?|₹|php|₱|r\\$|brl|f)';
// "Ksh1,500.00", "25000 FCFA", "10.000F", "UGX 20,000", "GHS 20.00"
const AMOUNT_RE = new RegExp(`(?:${CUR}\\s?(\\d[\\d\\s.,]*\\d|\\d))|(?:(\\d[\\d\\s.,]*\\d|\\d)\\s?${CUR}(?![a-z]))`, 'gi');
const NOT_THE_AMOUNT = /(solde|balance|saldo|frais|fee|fees|charges?|commission|cost|transaction cost|limite|limit)\W{0,3}[^.]{0,12}$/i;

function partyAfter(text: string, words: RegExp) {
  for (const m of text.matchAll(words)) {
    let rest = text.slice((m.index ?? 0) + m[0].length).trim();
    rest = rest.replace(/^(le|la|du|de|des|the|el|o|a)\s+/i, '');
    // Stop at a phone number in brackets, a date, a full stop or the next field.
    const stop = rest.search(/\s*(\(|\bon\b|\ble\b|\bal\b|\bem\b|\bat\b|\bref|\bid\b|\btxn|nouveau|new |votre|your |\.(\s|$)|,|;|\n| \d{1,2}\/)/i);
    let name = (stop > 0 ? rest.slice(0, stop) : rest.split(/\s+/).slice(0, 3).join(' ')).trim();
    // « 25000.00 FCFA » after « de » is the amount, not a person.
    if (!name || name.length > 60 || new RegExp(`^\\d[\\d\\s.,]*\\s?${CUR}\\b`, 'i').test(name) || /^\d{1,6}([.,]\d+)?$/.test(name)) continue;
    if (/^\+?\d[\d\s]+$/.test(name)) return name.replace(/\s/g, '');
    // « JOHN KAMAU 0712345678 » → « John Kamau ».
    name = name.replace(/\s+\+?\d[\d\s]{6,}$/, '').trim();
    return name.replace(/(^|\s)(\p{L})(\p{L}*)/gu, (_, sp: string, a: string, b: string) => sp + a.toUpperCase() + b.toLowerCase());
  }
  return undefined;
}

export function looksLikeMobileMoney(raw: string) {
  const t = fold(raw);
  return PROVIDERS.some(([re]) => re.test(t)) || (IN.test(t) || OUT.test(t)) && new RegExp(CUR, 'i').test(t);
}

export function parseSms(raw: string, farmActivities: string[] = []): SmsEntry {
  const text = raw.replace(/\s+/g, ' ').trim();
  const t = fold(text);
  const r: SmsEntry = { paymentMethod: 'mobile_money' };

  r.provider = PROVIDERS.find(([re]) => re.test(t))?.[1];
  const inAt = t.search(IN), outAt = t.search(OUT);
  if (inAt >= 0 && (outAt < 0 || inAt < outAt)) r.kind = 'income';
  else if (outAt >= 0) r.kind = 'expense';

  // The first amount that is not a balance or a fee.
  AMOUNT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = AMOUNT_RE.exec(text))) {
    if (NOT_THE_AMOUNT.test(text.slice(Math.max(0, m.index - 30), m.index))) continue;
    const v = parseAmount((m[1] ?? m[2]).replace(/[.,]$/, ''));
    if (v > 0) { r.amount = v; break; }
  }

  r.party = r.kind === 'income'
    ? partyAfter(text, /(?:^|\s)(from|de la part de|du|de|desde|de parte de)\s/gi)
    : partyAfter(text, /(?:^|\s)(sent to|paid to|to|à|a|vers|au|para|pour)\s/gi);
  if (r.party && /^(votre|your|su|seu|compte|account)/i.test(r.party)) delete r.party;

  // Operator reference: M-Pesa starts with it, others write "Ref", "ID", "Txn".
  const ref = text.match(/^([A-Z0-9]{8,12})\s+confirm/i)?.[1]
    ?? text.match(/\b(?:ref(?:erence)?|réf|id|txn ?id|transaction id|trans(?:action)? ?id|n°)\s*[:.#]?\s*([A-Z0-9][A-Z0-9.\-]{5,})/i)?.[1];
  if (ref) r.reference = ref.replace(/[.\-]+$/, '');

  const iso8601 = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const d = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/);
  if (iso8601 || d) {
    const iso = iso8601 ? iso8601[0]
      : `${d![3].length === 2 ? 2000 + Number(d![3]) : Number(d![3])}-${d![2].padStart(2, '0')}-${d![1].padStart(2, '0')}`;
    if (!Number.isNaN(Date.parse(iso)) && Date.parse(iso) <= Date.now() + 864e5) r.date = iso;
  }

  // The reason line sometimes says what it was for (« Motif: maïs »).
  const hint = parseEntry(text.replace(/orange money|m-?pesa/gi, ''), farmActivities);
  if (hint.category && (!r.kind || hint.kind === r.kind || !hint.kind)) r.category = hint.category;
  if (hint.activity) r.activity = hint.activity;
  return r;
}
