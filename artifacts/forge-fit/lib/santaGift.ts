import type { Language } from './i18n.ts';
// @ts-ignore node's test runner needs the explicit extension
import { getActiveExtraLanguage, type ExtraLanguage } from './i18nExtra.ts';
// @ts-ignore node's test runner needs the explicit extension
import { usdRateFor } from './foodPrice.ts';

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

/**
 * Whether the store's monthly price is the lower gift price. The store reports it in the buyer's own currency
 * (₺244.99, ¥600), so it is brought to dollars before being held against the regular dollar price. The rates are
 * rough, which is enough to tell the two prices apart. A currency without a rate is compared as it is.
 */
export function isGiftPrice(product: { price: number; currencyCode: string } | null | undefined): boolean {
  if (!product || !(product.price > 0)) return false;
  return product.price / (usdRateFor(product.currencyCode) ?? 1) < REGULAR_MONTHLY;
}

export type GiftState = 'claimed' | 'skipped' | null;

type Copy = {
  eyebrow: string; title: string; scratchHint: string; scratchHere: string;
  off: string; perMonth: string; perYear: string; until: string;
  claim: string; claimSub: string; skip: string;
  bannerTitle: string; bannerBody: string;
  wonEyebrow: string; wonTitle: string; wonSub: string; annualName: string;
  headline: string; seeFeatures: string; featuresTitle: string; close: string;
};

const COPY: Record<Language, Copy> = {
  tr: {
    eyebrow: 'NOEL BABA BİLETİ', title: 'Noel Baba’nın senin için bir hediyesi var', scratchHint: 'Parmağınla kazı, ne çıkacak bak',
    scratchHere: 'KAZI', off: 'İNDİRİM', perMonth: '/ay', perYear: '/yıl', until: 'Bu fiyat artık senin',
    claim: 'Hediyemi al, indirimi kap', claimSub: 'Daha güçlü bir sen, daha az fiyata.', skip: 'Şimdi değil',
    bannerTitle: 'Noel Baba fiyatı aktif', bannerBody: 'Hediyen uygulandı.',
    wonEyebrow: 'NOEL BABA HEDİYESİ', wonTitle: 'İndirimi kazandın!', wonSub: 'Yeni yıl fiyatı artık senin.', annualName: 'Yeni Yıl, Yeni Sen',
    headline: '%{p} İNDİRİM!', seeFeatures: 'Özellikleri gör', featuresTitle: 'GainMode Access ile neler açılıyor', close: 'Kapat',
  },
  en: {
    eyebrow: 'SANTA’S GIFT TICKET', title: 'Santa has a gift for you', scratchHint: 'Scratch with your finger and see what you got',
    scratchHere: 'SCRATCH', off: 'OFF', perMonth: '/mo', perYear: '/yr', until: 'This price is yours now',
    claim: 'Unwrap my discount', claimSub: 'A stronger you, for a lot less.', skip: 'Maybe later',
    bannerTitle: 'Santa’s price is on', bannerBody: 'Your gift is applied.',
    wonEyebrow: 'SANTA’S GIFT', wonTitle: 'You won the discount!', wonSub: 'Your new-year price is locked in.', annualName: 'New Year, New You',
    headline: '{p}% OFF!', seeFeatures: 'See the features', featuresTitle: 'What GainMode Access unlocks', close: 'Close',
  },
  de: {
    eyebrow: 'WEIHNACHTSMANN-TICKET', title: 'Der Weihnachtsmann hat ein Geschenk für dich', scratchHint: 'Rubbel mit dem Finger und schau, was drin ist',
    scratchHere: 'RUBBELN', off: 'RABATT', perMonth: '/Monat', perYear: '/Jahr', until: 'Dieser Preis gehört jetzt dir',
    claim: 'Geschenk auspacken, Rabatt sichern', claimSub: 'Ein stärkeres Du, für viel weniger.', skip: 'Später',
    bannerTitle: 'Weihnachtspreis aktiv', bannerBody: 'Dein Geschenk ist angewendet.',
    wonEyebrow: 'GESCHENK VOM WEIHNACHTSMANN', wonTitle: 'Rabatt gewonnen!', wonSub: 'Dein Neujahrspreis gehört dir.', annualName: 'Neues Jahr, neues Du',
    headline: '{p}% RABATT!', seeFeatures: 'Funktionen ansehen', featuresTitle: 'Das schaltet GainMode Access frei', close: 'Schließen',
  },
  fr: {
    eyebrow: 'TICKET DU PÈRE NOËL', title: 'Le Père Noël a un cadeau pour toi', scratchHint: 'Gratte avec ton doigt et découvre ton cadeau',
    scratchHere: 'GRATTE', off: 'DE RÉDUCTION', perMonth: '/mois', perYear: '/an', until: 'Ce prix est maintenant à toi',
    claim: 'Déballer ma réduction', claimSub: 'Un toi plus fort, pour bien moins cher.', skip: 'Plus tard',
    bannerTitle: 'Prix du Père Noël activé', bannerBody: 'Ton cadeau est appliqué.',
    wonEyebrow: 'CADEAU DU PÈRE NOËL', wonTitle: 'Réduction gagnée !', wonSub: 'Ton prix de nouvelle année est à toi.', annualName: 'Nouvelle année, nouveau toi',
    headline: '-{p}% !', seeFeatures: 'Voir les fonctions', featuresTitle: 'Ce que débloque GainMode Access', close: 'Fermer',
  },
  es: {
    eyebrow: 'TICKET DE PAPÁ NOEL', title: 'Papá Noel tiene un regalo para ti', scratchHint: 'Rasca con el dedo y descubre qué te tocó',
    scratchHere: 'RASCA', off: 'DE DESCUENTO', perMonth: '/mes', perYear: '/año', until: 'Este precio ya es tuyo',
    claim: 'Abrir mi descuento', claimSub: 'Un tú más fuerte, por mucho menos.', skip: 'Ahora no',
    bannerTitle: 'Precio de Papá Noel activo', bannerBody: 'Tu regalo está aplicado.',
    wonEyebrow: 'REGALO DE PAPÁ NOEL', wonTitle: '¡Ganaste el descuento!', wonSub: 'Tu precio de año nuevo ya es tuyo.', annualName: 'Año nuevo, nuevo tú',
    headline: '¡{p}% DTO!', seeFeatures: 'Ver las funciones', featuresTitle: 'Lo que desbloquea GainMode Access', close: 'Cerrar',
  },
};



export const GIFT_STORAGE_KEY = 'gainmode-santa-gift';

/** The usual price a gift price stands in for, ending in .99 (6.99 for 3.99, 49.99 for 29.99 in dollars). */
export function regularPriceFor(price: number, kind: 'monthly' | 'annual'): number {
  const ratio = kind === 'monthly' ? REGULAR_MONTHLY / GIFT_MONTHLY : REGULAR_ANNUAL / GIFT_ANNUAL;
  return Math.ceil(price * ratio - 0.005) - 0.01;
}

const EXTRA_COPY: Record<ExtraLanguage, Copy> = {
  pt: { eyebrow: 'INGRESSO DO PAPAI NOEL', title: 'O Papai Noel tem um presente para você', scratchHint: 'Raspe com o dedo e veja o que ganhou', scratchHere: 'RASPE', off: 'OFF', perMonth: '/mês', perYear: '/ano', until: 'Este preço agora é seu', claim: 'Abrir meu desconto', claimSub: 'Um você mais forte, por bem menos.', skip: 'Agora não', bannerTitle: 'Preço do Papai Noel ativo', bannerBody: 'Seu presente foi aplicado.', wonEyebrow: 'PRESENTE DO PAPAI NOEL', wonTitle: 'Você ganhou o desconto!', wonSub: 'Seu preço de ano novo está garantido.', annualName: 'Ano Novo, Novo Você', headline: '{p}% OFF!', seeFeatures: 'Ver os recursos', featuresTitle: 'O que o GainMode Access libera', close: 'Fechar' },
  it: { eyebrow: 'BIGLIETTO DI BABBO NATALE', title: 'Babbo Natale ha un regalo per te', scratchHint: 'Gratta con il dito e scopri cosa hai vinto', scratchHere: 'GRATTA', off: 'DI SCONTO', perMonth: '/mese', perYear: '/anno', until: 'Questo prezzo ora è tuo', claim: 'Scarta il mio sconto', claimSub: 'Un te più forte, a molto meno.', skip: 'Non ora', bannerTitle: 'Prezzo di Babbo Natale attivo', bannerBody: 'Il tuo regalo è stato applicato.', wonEyebrow: 'REGALO DI BABBO NATALE', wonTitle: 'Hai vinto lo sconto!', wonSub: 'Il tuo prezzo di nuovo anno è bloccato.', annualName: 'Anno nuovo, nuovo te', headline: 'SCONTO {p}%!', seeFeatures: 'Vedi le funzioni', featuresTitle: 'Cosa sblocca GainMode Access', close: 'Chiudi' },
  nl: { eyebrow: 'KERSTMANTICKET', title: 'De Kerstman heeft een cadeau voor je', scratchHint: 'Kras met je vinger en zie wat je wint', scratchHere: 'KRAS', off: 'KORTING', perMonth: '/maand', perYear: '/jaar', until: 'Deze prijs is nu van jou', claim: 'Mijn korting uitpakken', claimSub: 'Een sterkere jij, voor veel minder.', skip: 'Niet nu', bannerTitle: 'Kerstmanprijs actief', bannerBody: 'Je cadeau is toegepast.', wonEyebrow: 'CADEAU VAN DE KERSTMAN', wonTitle: 'Je hebt de korting gewonnen!', wonSub: 'Je nieuwjaarsprijs ligt vast.', annualName: 'Nieuw jaar, nieuwe jij', headline: '{p}% KORTING!', seeFeatures: 'Bekijk de functies', featuresTitle: 'Wat GainMode Access ontgrendelt', close: 'Sluiten' },
  pl: { eyebrow: 'BILET ŚWIĘTEGO MIKOŁAJA', title: 'Święty Mikołaj ma dla Ciebie prezent', scratchHint: 'Zdrap palcem i zobacz, co wygrałeś', scratchHere: 'ZDRAP', off: 'ZNIŻKI', perMonth: '/mies.', perYear: '/rok', until: 'Ta cena jest teraz Twoja', claim: 'Rozpakuj moją zniżkę', claimSub: 'Silniejszy Ty, za dużo mniej.', skip: 'Nie teraz', bannerTitle: 'Cena Mikołaja aktywna', bannerBody: 'Twój prezent został zastosowany.', wonEyebrow: 'PREZENT OD MIKOŁAJA', wonTitle: 'Wygrałeś zniżkę!', wonSub: 'Twoja noworoczna cena jest zablokowana.', annualName: 'Nowy rok, nowy Ty', headline: '{p}% ZNIŻKI!', seeFeatures: 'Zobacz funkcje', featuresTitle: 'Co odblokowuje GainMode Access', close: 'Zamknij' },
  ru: { eyebrow: 'БИЛЕТ ДЕДА МОРОЗА', title: 'У Деда Мороза есть для тебя подарок', scratchHint: 'Сотри пальцем и узнай, что выиграл', scratchHere: 'СОТРИ', off: 'СКИДКА', perMonth: '/мес.', perYear: '/год', until: 'Эта цена теперь твоя', claim: 'Развернуть скидку', claimSub: 'Более сильный ты, за гораздо меньшие деньги.', skip: 'Не сейчас', bannerTitle: 'Цена Деда Мороза активна', bannerBody: 'Твой подарок применён.', wonEyebrow: 'ПОДАРОК ОТ ДЕДА МОРОЗА', wonTitle: 'Ты выиграл скидку!', wonSub: 'Твоя новогодняя цена закреплена.', annualName: 'Новый год, новый ты', headline: 'СКИДКА {p}%!', seeFeatures: 'Смотреть функции', featuresTitle: 'Что открывает GainMode Access', close: 'Закрыть' },
  id: { eyebrow: 'TIKET SANTA', title: 'Santa punya hadiah untukmu', scratchHint: 'Gosok dengan jarimu dan lihat apa yang kamu dapat', scratchHere: 'GOSOK', off: 'DISKON', perMonth: '/bln', perYear: '/thn', until: 'Harga ini sekarang milikmu', claim: 'Buka diskonku', claimSub: 'Dirimu yang lebih kuat, dengan harga jauh lebih murah.', skip: 'Nanti saja', bannerTitle: 'Harga Santa aktif', bannerBody: 'Hadiahmu sudah diterapkan.', wonEyebrow: 'HADIAH DARI SANTA', wonTitle: 'Kamu memenangkan diskon!', wonSub: 'Harga tahun barumu sudah terkunci.', annualName: 'Tahun Baru, Kamu Baru', headline: 'DISKON {p}%!', seeFeatures: 'Lihat fitur', featuresTitle: 'Yang dibuka GainMode Access', close: 'Tutup' },
  ja: { eyebrow: 'サンタのギフトチケット', title: 'サンタからプレゼントがあるよ', scratchHint: '指でこすって、何が当たるか見てみよう', scratchHere: 'こすって', off: 'オフ', perMonth: '/月', perYear: '/年', until: 'この価格がずっとあなたのもの', claim: '割引を開ける', claimSub: 'もっと強いあなたを、ぐっとお得に。', skip: 'あとで', bannerTitle: 'サンタ価格が適用中', bannerBody: 'プレゼントが適用されました。', wonEyebrow: 'サンタからのプレゼント', wonTitle: '割引をゲット！', wonSub: '新年価格が確定しました。', annualName: '新年、新しいあなた', headline: '{p}%オフ！', seeFeatures: '機能を見る', featuresTitle: 'GainMode Accessで使えるようになること', close: '閉じる' },
  ko: { eyebrow: '산타의 선물 티켓', title: '산타가 너를 위한 선물을 준비했어요', scratchHint: '손가락으로 긁어서 뭐가 나왔는지 확인해 보세요', scratchHere: '긁기', off: '할인', perMonth: '/월', perYear: '/년', until: '이 가격은 이제 당신 거예요', claim: '할인 열기', claimSub: '더 강해진 나, 훨씬 저렴하게.', skip: '나중에', bannerTitle: '산타 가격 적용 중', bannerBody: '선물이 적용되었어요.', wonEyebrow: '산타의 선물', wonTitle: '할인을 받았어요!', wonSub: '새해 가격이 고정되었어요.', annualName: '새해, 새로운 나', headline: '{p}% 할인!', seeFeatures: '기능 보기', featuresTitle: 'GainMode Access로 열리는 것', close: '닫기' },
};

export function giftCopy(language: Language): Copy {
  // An extra language is stored as English plus a variant, so look the variant up first.
  const extra = language === 'en' ? getActiveExtraLanguage() : null;
  if (extra && EXTRA_COPY[extra]) return EXTRA_COPY[extra];
  return COPY[language] ?? COPY.en;
}
