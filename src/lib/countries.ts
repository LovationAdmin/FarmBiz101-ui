import type { Lang } from '@/i18n';

export type Country = { code: string; name: string; dial: string; currency: string; lang: Lang; sample: string };

// Countries FarmBiz targets first. `sample` is a placeholder national number.
export const COUNTRIES: Country[] = [
  { code: 'SN', name: 'Sénégal', dial: '221', currency: 'XOF', lang: 'fr', sample: '77 123 45 67' },
  { code: 'CI', name: 'Côte d’Ivoire', dial: '225', currency: 'XOF', lang: 'fr', sample: '07 12 34 56 78' },
  { code: 'ML', name: 'Mali', dial: '223', currency: 'XOF', lang: 'fr', sample: '76 12 34 56' },
  { code: 'BF', name: 'Burkina Faso', dial: '226', currency: 'XOF', lang: 'fr', sample: '70 12 34 56' },
  { code: 'BJ', name: 'Bénin', dial: '229', currency: 'XOF', lang: 'fr', sample: '01 90 12 34 56' },
  { code: 'TG', name: 'Togo', dial: '228', currency: 'XOF', lang: 'fr', sample: '90 12 34 56' },
  { code: 'NE', name: 'Niger', dial: '227', currency: 'XOF', lang: 'fr', sample: '93 12 34 56' },
  { code: 'GN', name: 'Guinée', dial: '224', currency: 'GNF', lang: 'fr', sample: '622 12 34 56' },
  { code: 'CM', name: 'Cameroun', dial: '237', currency: 'XAF', lang: 'fr', sample: '6 71 23 45 67' },
  { code: 'CD', name: 'RD Congo', dial: '243', currency: 'CDF', lang: 'fr', sample: '81 234 5678' },
  { code: 'MG', name: 'Madagascar', dial: '261', currency: 'MGA', lang: 'fr', sample: '32 12 345 67' },
  { code: 'MA', name: 'Maroc', dial: '212', currency: 'MAD', lang: 'fr', sample: '6 12 34 56 78' },
  { code: 'HT', name: 'Haïti', dial: '509', currency: 'HTG', lang: 'fr', sample: '34 12 3456' },
  { code: 'NG', name: 'Nigeria', dial: '234', currency: 'NGN', lang: 'en', sample: '803 123 4567' },
  { code: 'GH', name: 'Ghana', dial: '233', currency: 'GHS', lang: 'en', sample: '24 123 4567' },
  { code: 'KE', name: 'Kenya', dial: '254', currency: 'KES', lang: 'en', sample: '712 345678' },
  { code: 'UG', name: 'Uganda', dial: '256', currency: 'UGX', lang: 'en', sample: '772 123456' },
  { code: 'TZ', name: 'Tanzania', dial: '255', currency: 'TZS', lang: 'en', sample: '712 345 678' },
  { code: 'RW', name: 'Rwanda', dial: '250', currency: 'RWF', lang: 'en', sample: '78 123 4567' },
  { code: 'ET', name: 'Ethiopia', dial: '251', currency: 'ETB', lang: 'en', sample: '91 123 4567' },
  { code: 'ZM', name: 'Zambia', dial: '260', currency: 'ZMW', lang: 'en', sample: '97 1234567' },
  { code: 'ZA', name: 'South Africa', dial: '27', currency: 'ZAR', lang: 'en', sample: '82 123 4567' },
  { code: 'MZ', name: 'Moçambique', dial: '258', currency: 'MZN', lang: 'pt', sample: '82 123 4567' },
  { code: 'AO', name: 'Angola', dial: '244', currency: 'AOA', lang: 'pt', sample: '923 123 456' },
  { code: 'IN', name: 'India', dial: '91', currency: 'INR', lang: 'en', sample: '98765 43210' },
  { code: 'BD', name: 'Bangladesh', dial: '880', currency: 'BDT', lang: 'en', sample: '1812 345678' },
  { code: 'PK', name: 'Pakistan', dial: '92', currency: 'PKR', lang: 'en', sample: '301 2345678' },
  { code: 'NP', name: 'Nepal', dial: '977', currency: 'NPR', lang: 'en', sample: '984 1234567' },
  { code: 'PH', name: 'Philippines', dial: '63', currency: 'PHP', lang: 'en', sample: '917 123 4567' },
  { code: 'ID', name: 'Indonesia', dial: '62', currency: 'IDR', lang: 'en', sample: '812 3456 7890' },
  { code: 'VN', name: 'Việt Nam', dial: '84', currency: 'VND', lang: 'en', sample: '91 234 56 78' },
  { code: 'KH', name: 'Cambodia', dial: '855', currency: 'KHR', lang: 'en', sample: '12 345 678' },
  { code: 'MX', name: 'México', dial: '52', currency: 'MXN', lang: 'es', sample: '55 1234 5678' },
  { code: 'GT', name: 'Guatemala', dial: '502', currency: 'GTQ', lang: 'es', sample: '5123 4567' },
  { code: 'HN', name: 'Honduras', dial: '504', currency: 'HNL', lang: 'es', sample: '9123 4567' },
  { code: 'NI', name: 'Nicaragua', dial: '505', currency: 'NIO', lang: 'es', sample: '8123 4567' },
  { code: 'CO', name: 'Colombia', dial: '57', currency: 'COP', lang: 'es', sample: '321 1234567' },
  { code: 'PE', name: 'Perú', dial: '51', currency: 'PEN', lang: 'es', sample: '912 345 678' },
  { code: 'BO', name: 'Bolivia', dial: '591', currency: 'BOB', lang: 'es', sample: '71234567' },
  { code: 'EC', name: 'Ecuador', dial: '593', currency: 'USD', lang: 'es', sample: '99 123 4567' },
  { code: 'PY', name: 'Paraguay', dial: '595', currency: 'PYG', lang: 'es', sample: '961 456789' },
  { code: 'BR', name: 'Brasil', dial: '55', currency: 'BRL', lang: 'pt', sample: '11 91234 5678' },
  { code: 'FR', name: 'France', dial: '33', currency: 'EUR', lang: 'fr', sample: '6 12 34 56 78' },
];

export const CURRENCIES = Array.from(new Set(COUNTRIES.map((c) => c.currency).concat(['USD', 'EUR']))).sort();

export function findCountry(code?: string | null) {
  return COUNTRIES.find((c) => c.code === code);
}

// Guess the country from the browser's region (fr-SN, es-MX…) or time zone.
// The phone's time zone says where it is; its language often does not (a
// phone in Senegal is commonly set to « French (France) »). So the time
// zone comes first, then the language's region.
export function guessCountry(): Country {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const byTz: Record<string, string> = {
    'Africa/Dakar': 'SN', 'Africa/Abidjan': 'CI', 'Africa/Bamako': 'ML', 'Africa/Ouagadougou': 'BF', 'Africa/Porto-Novo': 'BJ',
    'Africa/Lome': 'TG', 'Africa/Niamey': 'NE', 'Africa/Conakry': 'GN', 'Africa/Lagos': 'NG', 'Africa/Accra': 'GH',
    'Africa/Nairobi': 'KE', 'Africa/Kampala': 'UG', 'Africa/Dar_es_Salaam': 'TZ', 'Africa/Kigali': 'RW', 'Africa/Addis_Ababa': 'ET',
    'Africa/Lusaka': 'ZM', 'Africa/Johannesburg': 'ZA', 'Africa/Maputo': 'MZ', 'Africa/Luanda': 'AO', 'Africa/Douala': 'CM',
    'Africa/Kinshasa': 'CD', 'Africa/Lubumbashi': 'CD', 'Indian/Antananarivo': 'MG', 'Africa/Casablanca': 'MA', 'America/Port-au-Prince': 'HT',
    'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Karachi': 'PK', 'Asia/Kathmandu': 'NP', 'Asia/Manila': 'PH',
    'Asia/Jakarta': 'ID', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Phnom_Penh': 'KH',
    'America/Mexico_City': 'MX', 'America/Guatemala': 'GT', 'America/Tegucigalpa': 'HN', 'America/Managua': 'NI', 'America/Bogota': 'CO',
    'America/Lima': 'PE', 'America/La_Paz': 'BO', 'America/Guayaquil': 'EC', 'America/Asuncion': 'PY', 'America/Sao_Paulo': 'BR',
    'Europe/Paris': 'FR',
  };
  const byZone = findCountry(byTz[tz]);
  if (byZone) return byZone;
  const tags = navigator.languages ?? [navigator.language];
  for (const tag of tags) {
    const c = findCountry(tag.split('-')[1]?.toUpperCase());
    if (c) return c;
  }
  return COUNTRIES[0];
}

// "+221 77…" built from the dial code and what the farmer typed. A number
// typed with its own + or 00 prefix wins over the selected country.
export function toE164(country: Country, local: string) {
  const raw = local.trim();
  if (raw.startsWith('+')) return '+' + raw.replace(/\D/g, '');
  if (raw.startsWith('00')) return '+' + raw.slice(2).replace(/\D/g, '');
  let digits = raw.replace(/\D/g, '');
  // Trunk prefix 0 (Nigeria 0803…, Kenya 0712…) is dropped in international form,
  // except where the 0 is part of the number (Côte d'Ivoire, Bénin).
  if (digits.startsWith('0') && !['CI', 'BJ'].includes(country.code)) digits = digits.replace(/^0+/, '');
  return `+${country.dial}${digits}`;
}

// "+221771012110" shown as "+221 77 101 21 10", grouped like the
// country's sample number, so it reads as people say it.
export function formatPhone(e164: string, country?: Country) {
  const c = country ?? COUNTRIES.find((x) => e164.startsWith('+' + x.dial));
  if (!c || !e164.startsWith('+' + c.dial)) return e164;
  const rest = e164.slice(c.dial.length + 1);
  const sizes = c.sample.split(' ').map((g) => g.length);
  const out: string[] = [];
  let i = 0;
  for (const n of sizes) { if (i >= rest.length) break; out.push(rest.slice(i, i + n)); i += n; }
  if (i < rest.length) out.push(rest.slice(i));
  return `+${c.dial} ${out.join(' ')}`;
}

export function flag(code: string) {
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
