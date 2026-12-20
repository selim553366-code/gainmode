import type { Language } from './i18n.ts';
// @ts-ignore node's test runner needs the explicit extension
import { getActiveExtraLanguage, type ExtraLanguage } from './i18nExtra.ts';

// The person can turn the winter look off in Settings; the app keeps the choice here so every screen sees it.
let winterEnabled = true;

export function setWinterEnabled(enabled: boolean) {
  winterEnabled = enabled;
}

/** True during the dates of the winter holidays (1 December to 2 January), whatever the setting says. */
export function isWinterDates(now = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 2);
}

/** The winter-holiday look runs from 1 December to 2 January, switches itself off afterwards, and can be turned off in Settings. */
export function isWinterSeason(now = new Date()): boolean {
  return winterEnabled && isWinterDates(now);
}

type Moment = 'early' | 'eve' | 'between' | 'newYearsEve' | 'newYear';

function momentOf(now: Date): Moment {
  const month = now.getMonth();
  const day = now.getDate();
  if (month === 0) return 'newYear';
  if (day === 31) return 'newYearsEve';
  if (day >= 26) return 'between';
  if (day >= 24) return 'eve';
  return 'early';
}

const GREETING: Record<Moment, Partial<Record<Language, string>> & { en: string }> = {
  early: { tr: 'Kış enerjisi bugün seninle.', en: 'Winter energy is with you today.', de: 'Winterenergie ist heute mit dir.', fr: 'L’énergie de l’hiver est avec toi.', es: 'La energía del invierno te acompaña hoy.' },
  eve: { tr: 'Mutlu Noeller, şampiyon.', en: 'Merry Christmas, champ.', de: 'Frohe Weihnachten, Champion.', fr: 'Joyeux Noël, champion.', es: 'Feliz Navidad, campeón.' },
  between: { tr: 'Yıl bitmeden son bir hamle.', en: 'One last push before the year ends.', de: 'Ein letzter Schub vor dem Jahresende.', fr: 'Un dernier effort avant la fin de l’année.', es: 'Un último empujón antes de que acabe el año.' },
  newYearsEve: { tr: 'Yeni yıla hazır mısın?', en: 'Ready for the new year?', de: 'Bereit für das neue Jahr?', fr: 'Prêt pour la nouvelle année ?', es: '¿Listo para el nuevo año?' },
  newYear: { tr: 'Mutlu yıllar! Yeni sayfa bugün.', en: 'Happy New Year! A fresh page starts today.', de: 'Frohes neues Jahr! Heute beginnt eine neue Seite.', fr: 'Bonne année ! Une page neuve commence aujourd’hui.', es: '¡Feliz Año Nuevo! Hoy empieza una página nueva.' },
};


const EXTRA_GREETING: Record<ExtraLanguage, Record<Moment, string>> = {
  pt: { early: 'A energia do inverno está com você hoje.', eve: 'Feliz Natal, campeão.', between: 'Um último impulso antes de o ano acabar.', newYearsEve: 'Pronto para o ano novo?', newYear: 'Feliz Ano Novo! Uma página nova começa hoje.' },
  it: { early: 'L’energia dell’inverno è con te oggi.', eve: 'Buon Natale, campione.', between: 'Un ultimo sforzo prima della fine dell’anno.', newYearsEve: 'Pronto per il nuovo anno?', newYear: 'Buon anno! Oggi inizia una pagina nuova.' },
  nl: { early: 'De winterenergie is vandaag met je.', eve: 'Vrolijk kerstfeest, kampioen.', between: 'Nog een laatste inspanning voor het jaar eindigt.', newYearsEve: 'Klaar voor het nieuwe jaar?', newYear: 'Gelukkig nieuwjaar! Vandaag begint een nieuwe bladzijde.' },
  pl: { early: 'Zimowa energia jest dziś z Tobą.', eve: 'Wesołych Świąt, mistrzu.', between: 'Ostatni zryw przed końcem roku.', newYearsEve: 'Gotowy na nowy rok?', newYear: 'Szczęśliwego Nowego Roku! Dziś zaczyna się nowa karta.' },
  ru: { early: 'Зимняя энергия сегодня с тобой.', eve: 'С Рождеством, чемпион.', between: 'Последний рывок до конца года.', newYearsEve: 'Готов к Новому году?', newYear: 'С Новым годом! Сегодня начинается новая страница.' },
  id: { early: 'Energi musim dingin menyertaimu hari ini.', eve: 'Selamat Natal, juara.', between: 'Satu dorongan terakhir sebelum tahun berakhir.', newYearsEve: 'Siap menyambut tahun baru?', newYear: 'Selamat Tahun Baru! Lembaran baru dimulai hari ini.' },
  ja: { early: '今日は冬のエネルギーがあなたと一緒。', eve: 'メリークリスマス、チャンピオン。', between: '今年が終わる前にもうひと踏ん張り。', newYearsEve: '新年の準備はいい？', newYear: 'あけましておめでとう！今日から新しいページ。' },
  ko: { early: '오늘은 겨울의 에너지가 함께해요.', eve: '메리 크리스마스, 챔피언.', between: '올해가 끝나기 전 마지막 스퍼트.', newYearsEve: '새해 맞을 준비됐나요?', newYear: '새해 복 많이 받으세요! 오늘 새 페이지가 시작돼요.' },
};

/** A short seasonal line for the home screen, or null outside the season. */
export function seasonGreeting(language: Language, now = new Date()): string | null {
  if (!isWinterSeason(now)) return null;
  const extra = language === 'en' ? getActiveExtraLanguage() : null;
  if (extra && EXTRA_GREETING[extra]) return EXTRA_GREETING[extra][momentOf(now)];
  const copy = GREETING[momentOf(now)];
  return copy[language] ?? copy.en;
}

/** Whole days left until 1 January, or null outside 1–31 December. 31 Dec gives 1. */
export function daysToNewYear(now = new Date()): number | null {
  if (!winterEnabled || now.getMonth() !== 11) return null;
  return 32 - now.getDate();
}

const COUNTDOWN: Record<Language, { one: string; many: (n: number) => string; label: string }> = {
  tr: { one: 'Yeni yıla 1 gün', many: (n) => `Yeni yıla ${n} gün`, label: 'Yılbaşı geri sayımı' },
  en: { one: '1 day to the new year', many: (n) => `${n} days to the new year`, label: 'New year countdown' },
  de: { one: 'Noch 1 Tag bis Neujahr', many: (n) => `Noch ${n} Tage bis Neujahr`, label: 'Neujahrs-Countdown' },
  fr: { one: '1 jour avant la nouvelle année', many: (n) => `${n} jours avant la nouvelle année`, label: 'Compte à rebours' },
  es: { one: '1 día para el año nuevo', many: (n) => `${n} días para el año nuevo`, label: 'Cuenta atrás' },
};


const EXTRA_COUNTDOWN: Record<ExtraLanguage, { label: string; one: string; many: string }> = {
  pt: { label: 'Contagem para o Ano Novo', one: '1 dia para o Ano Novo', many: '{n} dias para o Ano Novo' },
  it: { label: 'Conto alla rovescia', one: '1 giorno al nuovo anno', many: '{n} giorni al nuovo anno' },
  nl: { label: 'Aftellen naar nieuwjaar', one: 'Nog 1 dag tot nieuwjaar', many: 'Nog {n} dagen tot nieuwjaar' },
  pl: { label: 'Odliczanie do Nowego Roku', one: '1 dzień do Nowego Roku', many: '{n} dni do Nowego Roku' },
  ru: { label: 'До Нового года', one: 'Остался 1 день до Нового года', many: 'Дней до Нового года: {n}' },
  id: { label: 'Hitung mundur Tahun Baru', one: '1 hari menuju Tahun Baru', many: '{n} hari menuju Tahun Baru' },
  ja: { label: '新年までカウントダウン', one: '新年まであと1日', many: '新年まであと{n}日' },
  ko: { label: '새해 카운트다운', one: '새해까지 1일', many: '새해까지 {n}일' },
};

/** Text for the home countdown card, or null when it should be hidden. */
export function countdownCopy(language: Language, now = new Date()): { title: string; label: string; days: number } | null {
  const days = daysToNewYear(now);
  if (days === null) return null;
  const extra = language === 'en' ? getActiveExtraLanguage() : null;
  if (extra && EXTRA_COUNTDOWN[extra]) {
    const e = EXTRA_COUNTDOWN[extra];
    return { title: days === 1 ? e.one : e.many.replace('{n}', String(days)), label: e.label, days };
  }
  const copy = COUNTDOWN[language] ?? COUNTDOWN.en;
  return { title: days === 1 ? copy.one : copy.many(days), label: copy.label, days };
}

const SETTING: Record<string, { title: string; on: string; off: string }> = {
  tr: { title: 'Kış modu', on: 'Açık', off: 'Kapalı' },
  en: { title: 'Winter mode', on: 'On', off: 'Off' },
  de: { title: 'Wintermodus', on: 'An', off: 'Aus' },
  fr: { title: 'Mode hiver', on: 'Oui', off: 'Non' },
  es: { title: 'Modo invierno', on: 'Sí', off: 'No' },
  pt: { title: 'Modo inverno', on: 'Ligado', off: 'Desligado' },
  it: { title: 'Modalità invernale', on: 'Attivo', off: 'Spento' },
  nl: { title: 'Wintermodus', on: 'Aan', off: 'Uit' },
  pl: { title: 'Tryb zimowy', on: 'Wł.', off: 'Wył.' },
  ru: { title: 'Зимний режим', on: 'Вкл.', off: 'Выкл.' },
  id: { title: 'Mode musim dingin', on: 'Aktif', off: 'Mati' },
  ja: { title: '冬モード', on: 'オン', off: 'オフ' },
  ko: { title: '겨울 모드', on: '켜기', off: '끄기' },
};

/** Labels for the Settings switch that turns the winter look on or off. */
export function winterSettingCopy(language: Language) {
  const extra = language === 'en' ? getActiveExtraLanguage() : null;
  return SETTING[extra ?? language] ?? SETTING.en;
}
