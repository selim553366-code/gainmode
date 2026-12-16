import type { Language } from './i18n.ts';

/** The winter-holiday look runs from 1 December to 2 January and switches itself off afterwards. */
export function isWinterSeason(now = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 2);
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

/** A short seasonal line for the home screen, or null outside the season. */
export function seasonGreeting(language: Language, now = new Date()): string | null {
  if (!isWinterSeason(now)) return null;
  const copy = GREETING[momentOf(now)];
  return copy[language] ?? copy.en;
}
