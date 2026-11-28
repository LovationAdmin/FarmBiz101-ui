// How people actually pay in the countries FarmBiz serves (research of
// November 2026): mobile money in Africa, instant transfers and wallets in
// Latin America and Asia. Used to name the real operator on each entry and
// to show buyers how to pay the farm, with no contract or fee for FarmBiz.

export type ProviderKind = 'mobile_money' | 'wallet' | 'instant' | 'bank';
export type Provider = {
  id: string;
  name: string;
  kind: ProviderKind;
  countries: string[];
  // What the farmer gives buyers: a phone number, a key or an id.
  account: 'phone' | 'key' | 'id';
};

export const PROVIDERS: Provider[] = [
  // Africa — mobile money
  { id: 'wave', name: 'Wave', kind: 'mobile_money', countries: ['SN', 'CI', 'ML', 'BF', 'UG', 'GM'], account: 'phone' },
  { id: 'orange_money', name: 'Orange Money', kind: 'mobile_money', countries: ['SN', 'CI', 'ML', 'BF', 'CM', 'GN', 'MG', 'CD', 'NE', 'MA'], account: 'phone' },
  { id: 'mtn_momo', name: 'MTN MoMo', kind: 'mobile_money', countries: ['GH', 'UG', 'CM', 'CI', 'BJ', 'RW', 'ZM', 'GN'], account: 'phone' },
  { id: 'mpesa', name: 'M-Pesa', kind: 'mobile_money', countries: ['KE', 'TZ', 'CD', 'MZ', 'ET', 'GH'], account: 'phone' },
  { id: 'airtel_money', name: 'Airtel Money', kind: 'mobile_money', countries: ['KE', 'UG', 'TZ', 'ZM', 'RW', 'CD', 'NE', 'MG'], account: 'phone' },
  { id: 'moov_money', name: 'Moov Money', kind: 'mobile_money', countries: ['BJ', 'TG', 'CI', 'NE', 'BF', 'ML'], account: 'phone' },
  { id: 'free_money', name: 'Free Money', kind: 'mobile_money', countries: ['SN'], account: 'phone' },
  { id: 'tmoney', name: 'T-Money', kind: 'mobile_money', countries: ['TG'], account: 'phone' },
  { id: 'ecocash', name: 'EcoCash', kind: 'mobile_money', countries: ['ZW'], account: 'phone' },
  { id: 'telecel_cash', name: 'Telecel Cash', kind: 'mobile_money', countries: ['GH'], account: 'phone' },
  { id: 'opay', name: 'OPay', kind: 'wallet', countries: ['NG'], account: 'phone' },
  { id: 'palmpay', name: 'PalmPay', kind: 'wallet', countries: ['NG'], account: 'phone' },
  { id: 'mvola', name: 'MVola', kind: 'mobile_money', countries: ['MG'], account: 'phone' },
  { id: 'emola', name: 'e-Mola', kind: 'mobile_money', countries: ['MZ'], account: 'phone' },
  { id: 'unitel_money', name: 'Unitel Money', kind: 'mobile_money', countries: ['AO'], account: 'phone' },
  { id: 'telebirr', name: 'telebirr', kind: 'mobile_money', countries: ['ET'], account: 'phone' },
  // Latin America — instant transfers and wallets
  { id: 'pix', name: 'Pix', kind: 'instant', countries: ['BR'], account: 'key' },
  { id: 'mercado_pago', name: 'Mercado Pago', kind: 'wallet', countries: ['BR', 'MX', 'CO', 'PE'], account: 'id' },
  { id: 'nequi', name: 'Nequi', kind: 'wallet', countries: ['CO'], account: 'phone' },
  { id: 'daviplata', name: 'Daviplata', kind: 'wallet', countries: ['CO'], account: 'phone' },
  { id: 'yape', name: 'Yape', kind: 'wallet', countries: ['PE'], account: 'phone' },
  { id: 'plin', name: 'Plin', kind: 'wallet', countries: ['PE'], account: 'phone' },
  { id: 'spei', name: 'SPEI (CLABE)', kind: 'instant', countries: ['MX'], account: 'key' },
  { id: 'codi', name: 'CoDi', kind: 'instant', countries: ['MX'], account: 'phone' },
  { id: 'tigo_money', name: 'Tigo Money', kind: 'mobile_money', countries: ['GT', 'HN', 'BO', 'PY'], account: 'phone' },
  { id: 'qr_simple', name: 'QR Simple', kind: 'instant', countries: ['BO'], account: 'id' },
  { id: 'deuna', name: 'Deuna', kind: 'wallet', countries: ['EC'], account: 'phone' },
  { id: 'moncash', name: 'MonCash', kind: 'mobile_money', countries: ['HT'], account: 'phone' },
  // Asia — national instant rails and wallets
  { id: 'upi', name: 'UPI', kind: 'instant', countries: ['IN'], account: 'id' },
  { id: 'bkash', name: 'bKash', kind: 'mobile_money', countries: ['BD'], account: 'phone' },
  { id: 'nagad', name: 'Nagad', kind: 'mobile_money', countries: ['BD'], account: 'phone' },
  { id: 'easypaisa', name: 'Easypaisa', kind: 'mobile_money', countries: ['PK'], account: 'phone' },
  { id: 'jazzcash', name: 'JazzCash', kind: 'mobile_money', countries: ['PK'], account: 'phone' },
  { id: 'raast', name: 'Raast', kind: 'instant', countries: ['PK'], account: 'id' },
  { id: 'esewa', name: 'eSewa', kind: 'wallet', countries: ['NP'], account: 'phone' },
  { id: 'khalti', name: 'Khalti', kind: 'wallet', countries: ['NP'], account: 'phone' },
  { id: 'gcash', name: 'GCash', kind: 'wallet', countries: ['PH'], account: 'phone' },
  { id: 'maya', name: 'Maya', kind: 'wallet', countries: ['PH'], account: 'phone' },
  { id: 'qris', name: 'QRIS', kind: 'instant', countries: ['ID'], account: 'id' },
  { id: 'gopay', name: 'GoPay', kind: 'wallet', countries: ['ID'], account: 'phone' },
  { id: 'ovo', name: 'OVO', kind: 'wallet', countries: ['ID'], account: 'phone' },
  { id: 'dana', name: 'DANA', kind: 'wallet', countries: ['ID'], account: 'phone' },
  { id: 'momo_vn', name: 'MoMo', kind: 'wallet', countries: ['VN'], account: 'phone' },
  { id: 'vietqr', name: 'VietQR', kind: 'instant', countries: ['VN'], account: 'id' },
  { id: 'aba_khqr', name: 'ABA / KHQR', kind: 'instant', countries: ['KH'], account: 'id' },
  { id: 'wing', name: 'Wing', kind: 'wallet', countries: ['KH'], account: 'phone' },
  // Everywhere
  { id: 'bank_transfer', name: 'Virement / Bank', kind: 'bank', countries: [], account: 'key' },
];

export function providersFor(country?: string | null) {
  return PROVIDERS.filter((p) => p.countries.length && country && p.countries.includes(country));
}
export const providerName = (id?: string | null) => PROVIDERS.find((p) => p.id === id)?.name ?? '';

// Operator named in a mobile money SMS (lib/sms.ts) → provider id.
export function providerFromName(name?: string) {
  if (!name) return '';
  const n = name.toLowerCase();
  return PROVIDERS.find((p) => n.includes(p.name.toLowerCase().split(' ')[0]))?.id ?? '';
}

// A link that opens the payment in the buyer's app, where the rail has one.
export function payLink(provider: string, account: string, amount: number, payee: string) {
  if (provider === 'upi') {
    return `upi://pay?pa=${encodeURIComponent(account)}&pn=${encodeURIComponent(payee)}&am=${amount.toFixed(2)}&cu=INR`;
  }
  return null;
}
