// Turns a sentence said or typed by the farmer into an entry draft:
// « J'ai vendu 5 sacs de maïs à Ade pour 25 000 » → income, 25 000, crop sale,
// cereals, 5 bags, buyer Ade. French, English, Spanish and Portuguese.
import { parseAmount } from './money';
import type { Kind } from './categories';
import type { PaymentMethod } from './db';

export type ParsedEntry = {
  kind?: Kind;
  amount?: number;
  category?: string;
  activity?: string;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  party?: string;
  open?: 0 | 1;
  paymentMethod?: PaymentMethod;
  occurredOn?: 'yesterday';
};

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");

// Word lists are written without accents; the sentence is folded the same way.
const INCOME = /\b(vendu|vendue|vendus|vends|vend|vente|recu|recue|encaisse|gagne|sold|sell|selling|sale|received|earned|got paid|vendi|vendido|venta|recibi|cobre|gane|vendeu|venda|recebi|ganhei|cobrei)\b/;
const EXPENSE = /\b(achete|achetee|achat|paye|payee|depense|bought|buy|paid|spent|purchase|compre|compra|pague|gaste|comprei|paguei|gastei)\b/;
const OWED_TO_ME = /(me doit|doit me payer|owes me|me debe|me deve)/;
const I_OWE = /(\bje dois\b|\bi owe\b|\ble debo\b|\bdevo\b|\bje lui dois\b)/;
const UNPAID = /(a credit|pas encore paye|n'a pas paye|pas paye|va payer|on credit|not paid|unpaid|will pay|a credito|fiado|no ha pagado|nao pagou|vai pagar)/;
const MOBILE = /\b(mobile money|orange money|wave|m-?pesa|momo|mtn|airtel|moov|flooz|tmoney|pix|nequi|daviplata|gcash|bkash|upi|paytm)\b/;
const BANK = /\b(banque|virement|bank|transfer|banco|transferencia|deposito)\b/;
const CASH = /\b(especes|cash|liquide|efectivo|dinheiro vivo|en main propre)\b/;
const YESTERDAY = /\b(hier|yesterday|ayer|ontem)\b/;

type Rule = { re: RegExp; category: string; activity?: string };
const IN_RULES: Rule[] = [
  { re: /\b(lait|milk|leche|leite|fromage|cheese|queso|queijo)\b/, category: 'animal_products', activity: 'cattle' },
  { re: /\b(oeufs?|eggs?|huevos?|ovos?|plateaux d'oeufs)\b/, category: 'animal_products', activity: 'poultry' },
  { re: /\b(miel|honey|mel)\b/, category: 'animal_products', activity: 'bees' },
  { re: /\b(vaches?|boeufs?|taureaux?|veaux?|cows?|bulls?|oxen|cattle|vacas?|bueyes?|ganado|bois?|gado|novilhos?)\b/, category: 'livestock_sale', activity: 'cattle' },
  { re: /\b(chevres?|moutons?|brebis|beliers?|goats?|sheep|cabras?|ovejas?|ovelhas?|carneiros?)\b/, category: 'livestock_sale', activity: 'goats' },
  { re: /\b(cochons?|porcs?|pigs?|cerdos?|porcos?)\b/, category: 'livestock_sale', activity: 'pigs' },
  { re: /\b(poulets?|poules?|volailles?|pintades?|canards?|chickens?|hens?|poultry|pollos?|gallinas?|frangos?|galinhas?)\b/, category: 'livestock_sale', activity: 'poultry' },
  { re: /\b(poissons?|tilapia|silures?|fish|catfish|pescados?|peces|peixes?)\b/, category: 'livestock_sale', activity: 'fish' },
  { re: /\b(lapins?|escargots?|aulacodes?|agoutis?|cobayes?|cuys?|cuyes|rabbits?|snails?|grasscutters?|guinea pigs?|conejos?|caracoles|coelhos?|caracois)\b/, category: 'livestock_sale', activity: 'small_livestock' },
  { re: /\b(labour|labours|tractage|location du tracteur|ploughing|plowing|tractor hire|arado|aradura|lavoura)\b/, category: 'service' },
  { re: /\b(subvention|aide|don|subsidy|grant|aid|subsidio|ayuda|subsidio|ajuda|bolsa)\b/, category: 'support' },
  { re: /\b(mais|maize|corn|maiz|milho|riz|rice|arroz|mil|millet|sorgho|sorghum|ble|wheat|trigo|fonio|teff|cereales?)\b/, category: 'crop_sale', activity: 'cereals' },
  { re: /\b(tomates?|tomatoes?|oignons?|onions?|cebollas?|cebolas?|choux|cabbages?|repollos?|piments?|peppers?|chiles?|gombos?|okra|legumes|vegetables|verduras|hortalizas|salades?|aubergines?|carottes?)\b/, category: 'crop_sale', activity: 'vegetables' },
  { re: /\b(mangues?|mangos?|mangoes|bananes?|bananas?|plantains?|platanos?|ananas|pineapples?|pinas?|avocats?|avocados?|aguacates?|abacates?|oranges?|naranjas?|laranjas?|fruits?|frutas?)\b/, category: 'crop_sale', activity: 'fruits' },
  { re: /\b(manioc|cassava|yuca|mandioca|ignames?|yams?|names?|patates?|potatoes?|papas?|batatas?|taro|macabo)\b/, category: 'crop_sale', activity: 'tubers' },
  { re: /\b(cacao|cocoa|cafe|coffee|coton|cotton|algodon|algodao|arachides?|peanuts?|groundnuts?|mani|amendoim|soja|soy|soybeans?|anacarde|cashew|sesame|karite|shea|the|tea)\b/, category: 'crop_sale', activity: 'cash_crops' },
  { re: /\b(haricots?|niebe|beans?|frijoles?|feijao|recolte|harvest|cosecha|colheita)\b/, category: 'crop_sale' },
];
const OUT_RULES: Rule[] = [
  { re: /\b(semences?|graines?|plants?|seeds?|seedlings?|semillas?|sementes?|mudas?)\b/, category: 'seeds' },
  { re: /\b(engrais|uree|npk|fumier|compost|fertili[sz]ers?|manure|urea|abonos?|adubos?|estrume)\b/, category: 'fertilizer' },
  { re: /\b(pesticides?|insecticides?|herbicides?|fongicides?|traitements?|pulverisation|sprays?|fungicides?|plaguicidas?|agrotoxicos?|veneno)\b/, category: 'pesticide' },
  { re: /\b(aliments?|provende|son de ble|tourteau|fourrage|feed|bran|fodder|piensos?|alimento|racao|forragem)\b/, category: 'feed' },
  { re: /\b(veterinaire|vaccins?|vaccination|medicaments?|vet|vaccines?|medicine|drugs|veterinario|vacunas?|vacinas?|remedios?)\b/, category: 'veterinary' },
  { re: /\b(ouvriers?|main d'oeuvre|manoeuvres?|journaliers?|salaires?|workers?|labou?r|wages?|casual|peones?|jornal(es|eros)?|trabajadores?|trabalhadores?|diaristas?|salarios?)\b/, category: 'labor' },
  { re: /\b(carburant|essence|gasoil|gazole|diesel|fuel|petrol|gasoline|gasolina|combustivel)\b/, category: 'fuel' },
  { re: /\b(outils?|houes?|daba|machettes?|coupe-coupe|pulverisateurs?|pompes?|brouettes?|tools?|hoes?|machetes?|sprayers?|pumps?|herramientas?|ferramentas?|enxadas?)\b/, category: 'equipment' },
  { re: /\b(transport|motos?|taxi|camions?|charrette|trucks?|transporte|frete|fletes?|carreto)\b/, category: 'transport' },
  { re: /\b(eau|irrigation|arrosage|forage|water|agua|riego|rega)\b/, category: 'water' },
  { re: /\b(terrain|loyer|location de terre|terre|parcelle|land|rent|lease|alquiler|arriendo|terreno|aluguel|arrendamento)\b/, category: 'land' },
];
// Things bought that name the activity (« aliment pour les poules »).
const ACTIVITY_WORDS: Rule[] = IN_RULES.filter((r) => r.activity);

const UNITS: [RegExp, string][] = [
  [/^(sacs?|bags?|sacos?|sachets?)$/, 'bag'],
  [/^(kg|kilos?|kilogrammes?|kilograms?|kilogramos?|quilos?)$/, 'kg'],
  [/^(t|tonnes?|tons?|toneladas?)$/, 't'],
  [/^(l|litres?|liters?|litros?)$/, 'l'],
  [/^(tetes?|heads?|cabezas?|cabecas?)$/, 'head'],
  [/^(plateaux?|trays?|bandejas?|tabuleiros?|alveoles?)$/, 'tray'],
  [/^(bottes?|bunch(es)?|manojos?|molhos?)$/, 'bunch'],
  [/^(paniers?|baskets?|canastas?|cestos?)$/, 'basket'],
  [/^(pieces?|unites?|units?|pcs|unidades?|pecas?)$/, 'piece'],
];
const ANIMAL_UNIT = /^(vaches?|boeufs?|chevres?|moutons?|cochons?|porcs?|poulets?|poules?|cows?|goats?|sheep|pigs?|chickens?|hens?|vacas?|cabras?|ovejas?|cerdos?|pollos?|gallinas?|bois?|ovelhas?|porcos?|frangos?|galinhas?)$/;
// « 5000 le sac », « 5000 each », « 5000 cada uno »: the price is per unit.
const PER_UNIT_AFTER = /^(le |la |l'|chacun|chacune|each|apiece|cada|(par|per|por) (sac|kilo|kg|tete|plateau|litre|piece|bag|head|tray|unit|saco|unidad|unidade|cabeza|cabeca|quilo|bandeja)\b)/;
const MULT: [RegExp, number][] = [[/^(mille|thousand|mil|k)$/, 1e3], [/^(millions?|million|millon(es)?|milhao|milhoes)$/, 1e6]];
const NAME_STOP = /^(Le|La|Les|Un|Une|Pour|Hier|Ce|The|For|Yesterday|El|Los|Las|Por|Para|Ayer|O|Os|As|Um|Uma|Ontem|Mobile|Orange|Wave|Mpesa|M-Pesa)$/;

type Num = { value: number; start: number; end: number; next: string };

function numbers(raw: string): Num[] {
  const out: Num[] = [];
  const re = /\d+(?:[\s  .,]\d{3})*(?:[.,]\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    let value = parseAmount(m[0]);
    if (!Number.isFinite(value)) continue;
    const rest = raw.slice(m.index + m[0].length);
    const nextWord = fold(rest.trim().split(/[\s,;]+/)[0] ?? '');
    let end = m.index + m[0].length;
    for (const [mre, k] of MULT) if (mre.test(nextWord)) { value *= k; end += rest.indexOf(rest.trim().split(/[\s,;]+/)[0]) + nextWord.length; }
    out.push({ value, start: m.index, end, next: fold(raw.slice(end).trim().split(/[\s,;]+/)[0] ?? '') });
  }
  return out;
}

export function parseEntry(raw: string, farmActivities: string[] = []): ParsedEntry {
  const full = fold(raw);
  // « Orange Money » is a way to pay, not oranges.
  const text = full.replace(MOBILE, ' ');
  const r: ParsedEntry = {};

  const inc = INCOME.test(text), exp = EXPENSE.test(text);
  if (OWED_TO_ME.test(text)) { r.kind = 'income'; r.open = 1; }
  else if (I_OWE.test(text)) { r.kind = 'expense'; r.open = 1; }
  else if (inc && !exp) r.kind = 'income';
  else if (exp && !inc) r.kind = 'expense';
  else if (inc && exp) r.kind = text.search(INCOME) < text.search(EXPENSE) ? 'income' : 'expense';

  // Unknown direction: what is bought names the category better than the
  // animal it is for (« aliment des poules »).
  const rules = r.kind === 'expense' ? OUT_RULES : r.kind === 'income' ? IN_RULES : [...OUT_RULES, ...IN_RULES];
  for (const rule of rules) if (rule.re.test(text)) { r.category = rule.category; r.activity = rule.activity; break; }
  if (!r.kind && r.category) r.kind = OUT_RULES.some((x) => x.category === r.category) ? 'expense' : 'income';
  if (!r.activity) for (const rule of ACTIVITY_WORDS) if (rule.re.test(text)) { r.activity = rule.activity; break; }
  if (r.activity && farmActivities.length && !farmActivities.includes(r.activity)) delete r.activity;

  // Numbers: a quantity is followed by a unit or an animal; the amount is
  // what is left (the largest), or the unit price times the quantity.
  const nums = numbers(raw);
  const rest: Num[] = [];
  for (const n of nums) {
    const unit = UNITS.find(([re]) => re.test(n.next))?.[1] ?? (ANIMAL_UNIT.test(n.next) ? 'head' : undefined);
    if (unit && r.quantity === undefined && n.value < 1e6) { r.quantity = n.value; r.unit = unit; }
    else rest.push(n);
  }
  if (rest.length) {
    const amount = rest.reduce((a, b) => (b.value > a.value ? b : a));
    const after = fold(raw.slice(amount.end)).trim();
    if (r.quantity && PER_UNIT_AFTER.test(after)) {
      r.unitPrice = amount.value;
      r.amount = Math.round(amount.value * r.quantity * 100) / 100;
    } else {
      r.amount = amount.value;
      if (r.quantity) r.unitPrice = Math.round((amount.value / r.quantity) * 100) / 100;
    }
  }

  if (UNPAID.test(text)) r.open = 1;
  if (MOBILE.test(full)) r.paymentMethod = 'mobile_money';
  else if (BANK.test(text)) r.paymentMethod = 'bank';
  else if (CASH.test(text)) r.paymentMethod = 'cash';
  if (YESTERDAY.test(text)) r.occurredOn = 'yesterday';

  // A name after « à / to / de / from / chez / para »: words starting with a capital.
  const nameRe = /(?:^|\s)(?:à|a|au|aux|to|from|de|du|chez|para|pra|por)\s+(?:la |le |l'|the |el |o |a )?((?:(?:boutique|magasin|shop|store|tienda|loja|monsieur|madame|maman|tonton|tata|mr|mme|don|dona|seu|senhor|senhora|señor|señora)\s+)?(?:[A-ZÀ-Ý][\p{L}'’-]+)(?:\s+[A-ZÀ-Ý][\p{L}'’-]+){0,2})/gu;
  let nm: RegExpExecArray | null;
  while ((nm = nameRe.exec(raw))) {
    const words = nm[1].split(/\s+/).filter((w) => !NAME_STOP.test(w));
    if (words.length) { r.party = words.join(' ').replace(/^\p{Ll}/u, (c) => c.toUpperCase()); break; }
  }
  return r;
}
