import type { Language } from './i18n.ts';

/** Languages that translate the app's own text but share English for the rest of the content. */
export type ExtraLanguage = 'pt' | 'it' | 'nl' | 'pl' | 'ru' | 'id' | 'ja' | 'ko';
export type AppLanguage = Language | ExtraLanguage;

export const EXTRA_LANGUAGES: ExtraLanguage[] = ['pt', 'it', 'nl', 'pl', 'ru', 'id', 'ja', 'ko'];

export const extraLanguageLabels: Record<ExtraLanguage, string> = {
  pt: 'Português',
  it: 'Italiano',
  nl: 'Nederlands',
  pl: 'Polski',
  ru: 'Русский',
  id: 'Bahasa Indonesia',
  ja: '日本語',
  ko: '한국어',
};

// Loaded on first use, so code that never switches to an extra language (the node tests, for one) never touches the JSON.
const loaded: Partial<Record<ExtraLanguage, Record<string, string>>> = {};
function catalogFor(language: ExtraLanguage): Record<string, string> {
  const cached = loaded[language];
  if (cached) return cached;
  let catalog: Record<string, string>;
  switch (language) {
    case 'pt': catalog = require('./i18n-extra/pt.json'); break;
    case 'it': catalog = require('./i18n-extra/it.json'); break;
    case 'nl': catalog = require('./i18n-extra/nl.json'); break;
    case 'pl': catalog = require('./i18n-extra/pl.json'); break;
    case 'ru': catalog = require('./i18n-extra/ru.json'); break;
    case 'id': catalog = require('./i18n-extra/id.json'); break;
    case 'ja': catalog = require('./i18n-extra/ja.json'); break;
    default: catalog = require('./i18n-extra/ko.json');
  }
  loaded[language] = catalog;
  return catalog;
}

// Everything outside the translated catalog reads as English, so an extra language is stored as 'en' plus this variant.
let activeExtra: ExtraLanguage | null = null;

export function setActiveExtraLanguage(language: ExtraLanguage | null) {
  activeExtra = language;
}

export function getActiveExtraLanguage() {
  return activeExtra;
}

/** The translated text for the active extra language, or undefined when this key has no translation yet. */
export function extraTranslate(key: string): string | undefined {
  return activeExtra ? catalogFor(activeExtra)[key] : undefined;
}

export function isExtraLanguage(value: unknown): value is ExtraLanguage {
  return typeof value === 'string' && (EXTRA_LANGUAGES as string[]).includes(value);
}

/** Every language's name written in each interface language, so the list reads naturally in the chosen one. */
const LANGUAGE_NAMES: Record<AppLanguage, Record<AppLanguage, string>> = {
  tr: { tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca', pt: 'Portekizce', it: 'İtalyanca', nl: 'Felemenkçe', pl: 'Lehçe', ru: 'Rusça', id: 'Endonezce', ja: 'Japonca', ko: 'Korece' },
  en: { tr: 'Turkish', en: 'English', de: 'German', fr: 'French', es: 'Spanish', pt: 'Portuguese', it: 'Italian', nl: 'Dutch', pl: 'Polish', ru: 'Russian', id: 'Indonesian', ja: 'Japanese', ko: 'Korean' },
  de: { tr: 'Türkisch', en: 'Englisch', de: 'Deutsch', fr: 'Französisch', es: 'Spanisch', pt: 'Portugiesisch', it: 'Italienisch', nl: 'Niederländisch', pl: 'Polnisch', ru: 'Russisch', id: 'Indonesisch', ja: 'Japanisch', ko: 'Koreanisch' },
  fr: { tr: 'Turc', en: 'Anglais', de: 'Allemand', fr: 'Français', es: 'Espagnol', pt: 'Portugais', it: 'Italien', nl: 'Néerlandais', pl: 'Polonais', ru: 'Russe', id: 'Indonésien', ja: 'Japonais', ko: 'Coréen' },
  es: { tr: 'Turco', en: 'Inglés', de: 'Alemán', fr: 'Francés', es: 'Español', pt: 'Portugués', it: 'Italiano', nl: 'Neerlandés', pl: 'Polaco', ru: 'Ruso', id: 'Indonesio', ja: 'Japonés', ko: 'Coreano' },
  pt: { tr: 'Turco', en: 'Inglês', de: 'Alemão', fr: 'Francês', es: 'Espanhol', pt: 'Português', it: 'Italiano', nl: 'Holandês', pl: 'Polonês', ru: 'Russo', id: 'Indonésio', ja: 'Japonês', ko: 'Coreano' },
  it: { tr: 'Turco', en: 'Inglese', de: 'Tedesco', fr: 'Francese', es: 'Spagnolo', pt: 'Portoghese', it: 'Italiano', nl: 'Olandese', pl: 'Polacco', ru: 'Russo', id: 'Indonesiano', ja: 'Giapponese', ko: 'Coreano' },
  nl: { tr: 'Turks', en: 'Engels', de: 'Duits', fr: 'Frans', es: 'Spaans', pt: 'Portugees', it: 'Italiaans', nl: 'Nederlands', pl: 'Pools', ru: 'Russisch', id: 'Indonesisch', ja: 'Japans', ko: 'Koreaans' },
  pl: { tr: 'Turecki', en: 'Angielski', de: 'Niemiecki', fr: 'Francuski', es: 'Hiszpański', pt: 'Portugalski', it: 'Włoski', nl: 'Niderlandzki', pl: 'Polski', ru: 'Rosyjski', id: 'Indonezyjski', ja: 'Japoński', ko: 'Koreański' },
  ru: { tr: 'Турецкий', en: 'Английский', de: 'Немецкий', fr: 'Французский', es: 'Испанский', pt: 'Португальский', it: 'Итальянский', nl: 'Нидерландский', pl: 'Польский', ru: 'Русский', id: 'Индонезийский', ja: 'Японский', ko: 'Корейский' },
  id: { tr: 'Turki', en: 'Inggris', de: 'Jerman', fr: 'Prancis', es: 'Spanyol', pt: 'Portugis', it: 'Italia', nl: 'Belanda', pl: 'Polandia', ru: 'Rusia', id: 'Indonesia', ja: 'Jepang', ko: 'Korea' },
  ja: { tr: 'トルコ語', en: '英語', de: 'ドイツ語', fr: 'フランス語', es: 'スペイン語', pt: 'ポルトガル語', it: 'イタリア語', nl: 'オランダ語', pl: 'ポーランド語', ru: 'ロシア語', id: 'インドネシア語', ja: '日本語', ko: '韓国語' },
  ko: { tr: '튀르키예어', en: '영어', de: '독일어', fr: '프랑스어', es: '스페인어', pt: '포르투갈어', it: '이탈리아어', nl: '네덜란드어', pl: '폴란드어', ru: '러시아어', id: '인도네시아어', ja: '일본어', ko: '한국어' },
};

export function languageNameIn(ui: AppLanguage, target: AppLanguage): string {
  return LANGUAGE_NAMES[ui]?.[target] ?? LANGUAGE_NAMES.en[target];
}
