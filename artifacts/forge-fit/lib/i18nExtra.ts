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
