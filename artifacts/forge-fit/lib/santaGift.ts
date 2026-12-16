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
    scratchHere: 'KAZI', off: 'İNDİRİM', perMonth: '/ay', perYear: '/yıl', until: 'Bu fiyat artık senin',
    claim: 'Hediyemi al, indirimi kap', claimSub: 'Daha güçlü bir sen, daha az fiyata.', skip: 'Şimdi değil',
    bannerTitle: 'Noel Baba fiyatı aktif', bannerBody: 'Hediyen uygulandı.',
  },
  en: {
    eyebrow: 'SANTA’S GIFT TICKET', title: 'Santa has a gift for you', scratchHint: 'Scratch with your finger and see what you got',
    scratchHere: 'SCRATCH', off: 'OFF', perMonth: '/mo', perYear: '/yr', until: 'This price is yours now',
    claim: 'Unwrap my discount', claimSub: 'A stronger you, for a lot less.', skip: 'Maybe later',
    bannerTitle: 'Santa’s price is on', bannerBody: 'Your gift is applied.',
  },
  de: {
    eyebrow: 'WEIHNACHTSMANN-TICKET', title: 'Der Weihnachtsmann hat ein Geschenk für dich', scratchHint: 'Rubbel mit dem Finger und schau, was drin ist',
    scratchHere: 'RUBBELN', off: 'RABATT', perMonth: '/Monat', perYear: '/Jahr', until: 'Dieser Preis gehört jetzt dir',
    claim: 'Geschenk auspacken, Rabatt sichern', claimSub: 'Ein stärkeres Du, für viel weniger.', skip: 'Später',
    bannerTitle: 'Weihnachtspreis aktiv', bannerBody: 'Dein Geschenk ist angewendet.',
  },
  fr: {
    eyebrow: 'TICKET DU PÈRE NOËL', title: 'Le Père Noël a un cadeau pour toi', scratchHint: 'Gratte avec ton doigt et découvre ton cadeau',
    scratchHere: 'GRATTE', off: 'DE RÉDUCTION', perMonth: '/mois', perYear: '/an', until: 'Ce prix est maintenant à toi',
    claim: 'Déballer ma réduction', claimSub: 'Un toi plus fort, pour bien moins cher.', skip: 'Plus tard',
    bannerTitle: 'Prix du Père Noël activé', bannerBody: 'Ton cadeau est appliqué.',
  },
  es: {
    eyebrow: 'TICKET DE PAPÁ NOEL', title: 'Papá Noel tiene un regalo para ti', scratchHint: 'Rasca con el dedo y descubre qué te tocó',
    scratchHere: 'RASCA', off: 'DE DESCUENTO', perMonth: '/mes', perYear: '/año', until: 'Este precio ya es tuyo',
    claim: 'Abrir mi descuento', claimSub: 'Un tú más fuerte, por mucho menos.', skip: 'Ahora no',
    bannerTitle: 'Precio de Papá Noel activo', bannerBody: 'Tu regalo está aplicado.',
  },
};

export function giftCopy(language: Language): Copy {
  return COPY[language] ?? COPY.en;
}

export const GIFT_STORAGE_KEY = 'gainmode-santa-gift';

/** The usual price a gift price stands in for, ending in .99 (6.99 for 3.99, 49.99 for 29.99 in dollars). */
export function regularPriceFor(price: number, kind: 'monthly' | 'annual'): number {
  const ratio = kind === 'monthly' ? REGULAR_MONTHLY / GIFT_MONTHLY : REGULAR_ANNUAL / GIFT_ANNUAL;
  return Math.ceil(price * ratio - 0.005) - 0.01;
}
