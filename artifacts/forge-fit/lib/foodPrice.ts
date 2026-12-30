import type { Language } from './i18n.ts';
// @ts-ignore node's test runner needs the explicit extension
import { getActiveExtraLanguage } from './i18nExtra.ts';

/**
 * "About 1.5 döner" for the monthly plan: the price put next to a local everyday food. The food prices are
 * rough estimates in each country's own currency and need an occasional update; they are only used for this one line.
 */
export type FoodKind = 'doner' | 'coffee' | 'currywurst' | 'croissant' | 'tapa' | 'frikandel' | 'nata' | 'coxinha' | 'taco' | 'pierogi' | 'ramen' | 'kimbap' | 'nasigoreng';
type Region = { food: string; kind: FoodKind; currency: string; price: number; usdRate: number };

const REGIONS: Record<string, Region> = {
  TR: { food: 'döner', kind: 'doner', currency: 'TRY', price: 220, usdRate: 42 },
  US: { food: 'latte', kind: 'coffee', currency: 'USD', price: 5.5, usdRate: 1 },
  GB: { food: 'flat white', kind: 'coffee', currency: 'GBP', price: 3.8, usdRate: 0.78 },
  DE: { food: 'Currywurst', kind: 'currywurst', currency: 'EUR', price: 5, usdRate: 0.92 },
  FR: { food: 'croissant', kind: 'croissant', currency: 'EUR', price: 1.6, usdRate: 0.92 },
  ES: { food: 'tapa', kind: 'tapa', currency: 'EUR', price: 3, usdRate: 0.92 },
  IT: { food: 'cornetto', kind: 'croissant', currency: 'EUR', price: 1.5, usdRate: 0.92 },
  NL: { food: 'frikandel', kind: 'frikandel', currency: 'EUR', price: 3, usdRate: 0.92 },
  PT: { food: 'pastel de nata', kind: 'nata', currency: 'EUR', price: 1.4, usdRate: 0.92 },
  BR: { food: 'coxinha', kind: 'coxinha', currency: 'BRL', price: 9, usdRate: 5.6 },
  MX: { food: 'taco', kind: 'taco', currency: 'MXN', price: 28, usdRate: 19 },
  PL: { food: 'pierogi', kind: 'pierogi', currency: 'PLN', price: 22, usdRate: 4 },
  JP: { food: 'ramen', kind: 'ramen', currency: 'JPY', price: 1000, usdRate: 150 },
  KR: { food: 'kimbap', kind: 'kimbap', currency: 'KRW', price: 4500, usdRate: 1350 },
  ID: { food: 'nasi goreng', kind: 'nasigoreng', currency: 'IDR', price: 25000, usdRate: 16000 },
};

/** Rough units of a currency per US dollar, or null when it is not in the table above. */
export function usdRateFor(currency: string): number | null {
  return Object.values(REGIONS).find((region) => region.currency === currency)?.usdRate ?? null;
}

const TEXT: Record<Language, { about: string; cheap: string }> = {
  tr: { about: '≈ {n} {food} fiyatı', cheap: 'Bir {food} fiyatından az' },
  en: { about: '≈ {n} {food}', cheap: 'Less than 1 {food}' },
  de: { about: '≈ {n} {food}', cheap: 'Weniger als 1 {food}' },
  fr: { about: '≈ {n} {food}', cheap: 'Moins d’1 {food}' },
  es: { about: '≈ {n} {food}', cheap: 'Menos que 1 {food}' },
};

export function regionFromLocale(locale: string): string | null {
  const parts = locale.replace('_', '-').split('-');
  const region = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
  return /^[A-Z]{2}$/.test(region) ? region : null;
}

/** The comparison line, or null when this country has no food or the store's currency is not the country's own. */
export function foodComparison({ region, currency, price, language, converted = false }: {
  region: string | null;
  currency: string;
  price: number;
  language: Language;
  /** Preview only: the price is in dollars, so it is converted with a fixed rate instead of being rejected. */
  converted?: boolean;
}): string | null {
  const entry = region ? REGIONS[region] : undefined;
  if (!entry || !(price > 0)) return null;
  let local = price;
  if (currency !== entry.currency) {
    if (!converted) return null;
    local = price * entry.usdRate;
  }
  const ratio = local / entry.price;
  const text = TEXT[language] ?? TEXT.en;
  if (ratio <= 1) return text.cheap.replace('{food}', entry.food);
  const half = Math.round(ratio * 2) / 2;
  let amount = String(half);
  try { amount = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(half); } catch { /* keep the plain number */ }
  return text.about.replace('{n}', amount).replace('{food}', entry.food);
}

const LANGUAGE_REGION: Record<string, string> = {
  tr: 'TR', en: 'US', de: 'DE', fr: 'FR', es: 'ES', pt: 'BR', it: 'IT', nl: 'NL', pl: 'PL', ja: 'JP', ko: 'KR', id: 'ID',
};

/** The country the person most likely is in: the device locale's region, else the one that speaks the app language. */
export function guessRegion(locale: string, language: Language): string | null {
  const fromLocale = regionFromLocale(locale);
  if (fromLocale) return fromLocale;
  const extra = language === 'en' ? getActiveExtraLanguage() : null;
  return LANGUAGE_REGION[extra ?? language] ?? null;
}

/** Which drawing goes with the food of this country, or null when it has none. */
export function foodKindFor(region: string | null): FoodKind | null {
  return (region && REGIONS[region]?.kind) || null;
}
