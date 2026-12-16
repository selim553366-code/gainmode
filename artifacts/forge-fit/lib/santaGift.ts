import type { Language } from './i18n.ts';

/** The regular prices, and the ones Santa's gift brings them down to. */
export const REGULAR_MONTHLY = 6.99;
export const REGULAR_ANNUAL = 49.99;
export const GIFT_MONTHLY = 3.99;
export const GIFT_ANNUAL = 29.99;

/** Whole-number percentage a price drops by. */
export function percentOff(regular: number, gift: number): number {
  if (!(regular > 0) || gift >= regular) return 0;
  return Math.round((1 - gift / regular) * 100);
}

export type GiftState = 'claimed' | 'skipped' | null;

type Copy = {
  eyebrow: string; title: string; scratchHint: string; scratchHere: string;
  off: string; perMonth: string; perYear: string; until: string;
  claim: string; claimSub: string; skip: string;
  bannerTitle: string; bannerBody: string;
};

const COPY: Record<Language, Copy> = {
  tr: {
    eyebrow: 'NOEL BABA BİLETİ', title: 'Noel Baba’nın senin için bir hediyesi var', scratchHint: 'Parmağınla kazı, ne çıkacak bak',
    scratchHere: 'KAZI', off: 'İNDİRİM', perMonth: '/ay', perYear: '/yıl', until: '2 Ocak’a kadar geçerli',
    claim: 'Hediyemi al, indirimi kap', claimSub: 'Daha güçlü bir sen, daha az fiyata.', skip: 'Şimdi değil',
    bannerTitle: 'Noel Baba fiyatı aktif', bannerBody: 'Hediyen uygulandı, 2 Ocak’a kadar geçerli.',
  },
  en: {
    eyebrow: 'SANTA’S GIFT TICKET', title: 'Santa has a gift for you', scratchHint: 'Scratch with your finger and see what you got',
    scratchHere: 'SCRATCH', off: 'OFF', perMonth: '/mo', perYear: '/yr', until: 'Valid until 2 January',
    claim: 'Unwrap my discount', claimSub: 'A stronger you, for a lot less.', skip: 'Maybe later',
    bannerTitle: 'Santa’s price is on', bannerBody: 'Your gift is applied until 2 January.',
  },
  de: {
    eyebrow: 'WEIHNACHTSMANN-TICKET', title: 'Der Weihnachtsmann hat ein Geschenk für dich', scratchHint: 'Rubbel mit dem Finger und schau, was drin ist',
    scratchHere: 'RUBBELN', off: 'RABATT', perMonth: '/Monat', perYear: '/Jahr', until: 'Gültig bis 2. Januar',
    claim: 'Geschenk auspacken, Rabatt sichern', claimSub: 'Ein stärkeres Du, für viel weniger.', skip: 'Später',
    bannerTitle: 'Weihnachtspreis aktiv', bannerBody: 'Dein Geschenk gilt bis 2. Januar.',
  },
  fr: {
    eyebrow: 'TICKET DU PÈRE NOËL', title: 'Le Père Noël a un cadeau pour toi', scratchHint: 'Gratte avec ton doigt et découvre ton cadeau',
    scratchHere: 'GRATTE', off: 'DE RÉDUCTION', perMonth: '/mois', perYear: '/an', until: 'Valable jusqu’au 2 janvier',
    claim: 'Déballer ma réduction', claimSub: 'Un toi plus fort, pour bien moins cher.', skip: 'Plus tard',
    bannerTitle: 'Prix du Père Noël activé', bannerBody: 'Ton cadeau est appliqué jusqu’au 2 janvier.',
  },
  es: {
    eyebrow: 'TICKET DE PAPÁ NOEL', title: 'Papá Noel tiene un regalo para ti', scratchHint: 'Rasca con el dedo y descubre qué te tocó',
    scratchHere: 'RASCA', off: 'DE DESCUENTO', perMonth: '/mes', perYear: '/año', until: 'Válido hasta el 2 de enero',
    claim: 'Abrir mi descuento', claimSub: 'Un tú más fuerte, por mucho menos.', skip: 'Ahora no',
    bannerTitle: 'Precio de Papá Noel activo', bannerBody: 'Tu regalo se aplica hasta el 2 de enero.',
  },
};

export function giftCopy(language: Language): Copy {
  return COPY[language] ?? COPY.en;
}

export const GIFT_STORAGE_KEY = 'gainmode-santa-gift';
