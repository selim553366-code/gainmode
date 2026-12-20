import type { Language } from '@/lib/i18n';

type Words = Record<Language, string>;
export type EventIcon = 'rocket' | 'moon' | 'globe' | 'crown' | 'orbit';

/** Real durations, from short to long. A streak is compared with the longest one it has reached. */
const EVENTS: { days: number; approx?: boolean; icon: EventIcon; name: Words }[] = [
  { days: 3, icon: 'rocket', name: { tr: 'Apollo 11’in Ay’a yolculuğu', en: 'Apollo 11’s trip to the Moon', de: 'Apollo 11s Reise zum Mond', fr: 'Le voyage d’Apollo 11 vers la Lune', es: 'El viaje de Apollo 11 a la Luna' } },
  { days: 8, icon: 'rocket', name: { tr: 'Apollo 11’in tüm görevi', en: 'The whole Apollo 11 mission', de: 'Die gesamte Apollo-11-Mission', fr: 'Toute la mission Apollo 11', es: 'La misión completa de Apollo 11' } },
  { days: 12, icon: 'rocket', name: { tr: 'Apollo 17’nin Ay görevi', en: 'The Apollo 17 Moon mission', de: 'Die Mondmission Apollo 17', fr: 'La mission lunaire Apollo 17', es: 'La misión lunar Apollo 17' } },
  { days: 14, approx: true, icon: 'rocket', name: { tr: 'Gemini 7’nin uzay uçuşu (1965)', en: 'The Gemini 7 spaceflight (1965)', de: 'Der Gemini-7-Raumflug (1965)', fr: 'Le vol spatial Gemini 7 (1965)', es: 'El vuelo espacial Gemini 7 (1965)' } },
  { days: 27, approx: true, icon: 'moon', name: { tr: 'Ay’ın Dünya çevresindeki bir turu', en: 'One orbit of the Moon around Earth', de: 'Ein Umlauf des Mondes um die Erde', fr: 'Un tour de la Lune autour de la Terre', es: 'Una órbita de la Luna alrededor de la Tierra' } },
  { days: 80, icon: 'globe', name: { tr: 'Jules Verne’in “80 Günde Devri Alem”i', en: 'Jules Verne’s “Around the World in 80 Days”', de: 'Jules Vernes „In 80 Tagen um die Welt“', fr: 'Le « Tour du monde en 80 jours » de Jules Verne', es: 'La “Vuelta al mundo en 80 días” de Julio Verne' } },
  { days: 100, icon: 'crown', name: { tr: 'Napolyon’un “Yüz Gün” dönemi (1815)', en: 'Napoleon’s “Hundred Days” (1815)', de: 'Napoleons „Hundert Tage“ (1815)', fr: 'Les « Cent-Jours » de Napoléon (1815)', es: 'Los “Cien Días” de Napoleón (1815)' } },
  { days: 365, icon: 'orbit', name: { tr: 'Dünya’nın Güneş çevresindeki bir turu', en: 'One lap of Earth around the Sun', de: 'Eine Runde der Erde um die Sonne', fr: 'Un tour de la Terre autour du Soleil', es: 'Una vuelta de la Tierra alrededor del Sol' } },
];

export function streakComparison(days: number, language: Language): { icon: EventIcon; line: string } | null {
  const hit = [...EVENTS].reverse().find((event) => days >= event.days);
  if (!hit) return null;
  const name = hit.name[language] ?? hit.name.en;
  const length = `${hit.approx ? '~' : ''}${hit.days}`;
  const beat = days > hit.days;
  const lines: Record<Language, string> = {
    tr: `${name}: ${length} gün. ${beat ? 'Serin bunu geçti.' : 'Serin tam o kadar.'}`,
    en: `${name}: ${length} days. ${beat ? 'Your streak is longer.' : 'Your streak matches it.'}`,
    de: `${name}: ${length} Tage. ${beat ? 'Deine Serie ist länger.' : 'Deine Serie ist genauso lang.'}`,
    fr: `${name} : ${length} jours. ${beat ? 'Ta série est plus longue.' : 'Ta série est égale.'}`,
    es: `${name}: ${length} días. ${beat ? 'Tu racha es más larga.' : 'Tu racha es igual.'}`,
  };
  return { icon: hit.icon, line: lines[language] ?? lines.en };
}

export type ThingIcon = 'glass' | 'football' | 'milk' | 'pineapple' | 'bowling';
const THINGS: { kg: number; icon: ThingIcon; name: Words }[] = [
  { kg: 0.25, icon: 'glass', name: { tr: 'su bardağı dolusu su', en: 'glasses of water', de: 'Gläser Wasser', fr: 'verres d’eau', es: 'vasos de agua' } },
  { kg: 0.43, icon: 'football', name: { tr: 'futbol topu', en: 'footballs', de: 'Fußbälle', fr: 'ballons de foot', es: 'balones de fútbol' } },
  { kg: 1, icon: 'milk', name: { tr: 'litre süt', en: 'litres of milk', de: 'Liter Milch', fr: 'litres de lait', es: 'litros de leche' } },
  { kg: 1.5, icon: 'pineapple', name: { tr: 'ananas', en: 'pineapples', de: 'Ananas', fr: 'ananas', es: 'piñas' } },
  { kg: 6.4, icon: 'bowling', name: { tr: 'bowling topu', en: 'bowling balls', de: 'Bowlingkugeln', fr: 'boules de bowling', es: 'bolas de bolos' } },
];

/** What the weight change is roughly worth, e.g. 0.8 kg is about 2 footballs. */
export function weightComparison(kg: number, language: Language): { icon: ThingIcon; count: number; line: string } | null {
  const amount = Math.abs(kg);
  if (amount < 0.2) return null;
  const thing = [...THINGS].reverse().find((item) => amount / item.kg >= 0.9) ?? THINGS[0];
  const count = Math.max(1, Math.round(amount / thing.kg));
  const name = thing.name[language] ?? thing.name.en;
  const lead: Record<Language, string> = { tr: 'Yaklaşık', en: 'About', de: 'Etwa', fr: 'Environ', es: 'Unas' };
  return { icon: thing.icon, count, line: `${lead[language] ?? lead.en} ${count} ${name}` };
}
