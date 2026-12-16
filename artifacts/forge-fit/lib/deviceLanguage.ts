import type { Language } from './i18n';
// @ts-ignore node's test runner needs the explicit extension
import { isExtraLanguage, type ExtraLanguage } from './i18nExtra.ts';

const supported: Language[] = ['tr', 'en', 'de', 'fr', 'es'];

/** Map a locale tag such as "de-DE" or "pt_BR" to an app language; English when the phone's language is not supported. */
export function languageFromLocale(locale: string | null | undefined): Language {
  const code = (locale ?? '').toLowerCase().split(/[-_]/)[0] as Language;
  return supported.includes(code) ? code : 'en';
}

/** The phone's language on first launch; the user can still change it in the app. */
export function detectDeviceLanguage(): Language {
  try {
    const nav = (globalThis as { navigator?: { languages?: readonly string[]; language?: string } }).navigator;
    const locale = nav?.languages?.[0] ?? nav?.language ?? Intl.DateTimeFormat().resolvedOptions().locale;
    return languageFromLocale(locale);
  } catch {
    return 'en';
  }
}

/** The phone's language when it is one of the extra (English-based) languages, otherwise null. */
export function detectDeviceVariant(): ExtraLanguage | null {
  try {
    const nav = (globalThis as { navigator?: { languages?: readonly string[]; language?: string } }).navigator;
    const locale = nav?.languages?.[0] ?? nav?.language ?? Intl.DateTimeFormat().resolvedOptions().locale;
    const code = (locale ?? '').toLowerCase().split(/[-_]/)[0];
    return isExtraLanguage(code) ? code : null;
  } catch {
    return null;
  }
}
