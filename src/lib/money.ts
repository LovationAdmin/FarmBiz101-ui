const cache = new Map<string, Intl.NumberFormat>();

// Amounts follow the currency's own decimals (none for XOF, two for USD) and
// the farmer's language for separators.
export function formatMoney(amount: number, currency: string, locale: string, opts: { sign?: boolean } = {}) {
  const key = `${locale}|${currency}|${opts.sign}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.NumberFormat(locale, {
        style: 'currency', currency, currencyDisplay: 'narrowSymbol',
        signDisplay: opts.sign ? 'exceptZero' : 'auto',
      });
    } catch {
      f = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
    }
    cache.set(key, f);
  }
  return f.format(amount);
}

export function currencyDecimals(currency: string) {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function currencySymbol(currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
  } catch {
    return currency;
  }
}

// "150 000", "1.500,5"… → 150000 / 1500.5. Accepts the farmer's separators.
// What the farmer types, grouped as it is read: « 60000 » shows « 60 000 ».
// Only the whole part is grouped; parseAmount ignores the spaces.
export function typingAmount(raw: string) {
  const v = raw.replace(/[^\d.,]/g, '');
  const cut = v.search(/[.,]\d{0,2}$/);
  const int = cut >= 0 ? v.slice(0, cut) : v;
  const tail = cut >= 0 ? v.slice(cut) : '';
  const digits = int.replace(/\D/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + tail;
}

export function parseAmount(raw: string): number {
  const s = raw.replace(/[\s  ]/g, '');
  if (!s) return NaN;
  // The same separator more than once can only group thousands: 1.500.000, 1,250,000.
  for (const sep of ['.', ',']) {
    if (s.split(sep).length > 2) {
      const other = sep === '.' ? ',' : '.';
      const [int, frac = ''] = s.split(other);
      const n = Number(int.split(sep).join('') + (frac ? '.' + frac : ''));
      return Number.isFinite(n) ? n : NaN;
    }
  }
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const decSep = lastComma > lastDot ? ',' : '.';
  const parts = s.split(decSep);
  let intPart = parts[0];
  let frac = parts.length > 1 ? parts[parts.length - 1] : '';
  // A single separator followed by exactly 3 digits is a thousands separator.
  if (parts.length === 2 && frac.length === 3 && !(decSep === '.' && lastComma >= 0)) {
    intPart = intPart + frac;
    frac = '';
  }
  const n = Number(intPart.replace(/[.,]/g, '') + (frac ? '.' + frac : ''));
  return Number.isFinite(n) ? n : NaN;
}

// Font size that keeps a figure on one line: bold digits are about 0.6 em
// wide. `inset` is the horizontal space taken by margins and padding around
// the row; `columns` splits what is left (minus `gap` px between columns).
export function fitSize(text: string, max: number, inset = 72, columns = 1, gap = 0) {
  const width = `((min(100vw, 576px) - ${inset}px - ${gap * (columns - 1)}px) / ${columns})`;
  return `min(${max}px, calc(${width} / ${(text.length * 0.6).toFixed(2)}))`;
}
