import type { Language } from '@/lib/i18n';

type Pack = {
  coachEyebrow: string; coachUnit: string; coachAvg: string; coachFavorite: string; coachShare: string;
  photosEyebrow: string; photosLine: string; photosNote: string;
  balanceEyebrow: string; balanceUnit: string; balanceUnder: string; balanceOver: string; balanceFat: string; balanceFatUnit: string;
  balanceGoodCut: string; balanceGoodGain: string; balanceNeutral: string;
};

export const EXTRA_COPY: Record<Language, Pack> = {
  tr: {
    coachEyebrow: 'AI KOÇ', coachUnit: 'mesaj yazdın', coachAvg: 'kelimelik sorular', coachFavorite: 'En çok sorduğun konu', coachShare: 'mesajlarının',
    photosEyebrow: 'YEMEK FOTOĞRAFI', photosLine: 'öğünü fotoğrafla kaydettin', photosNote: 'Her kare bir öğün, her öğün bir veri.',
    balanceEyebrow: 'KALORİ DENGESİ', balanceUnit: 'kcal', balanceUnder: 'Hedefinin altında kaldın.', balanceOver: 'Hedefinin üstüne çıktın.', balanceFat: 'Kabaca', balanceFatUnit: 'g yağ eşdeğeri',
    balanceGoodCut: 'Hedefine uygun bir açık.', balanceGoodGain: 'Kas için doğru yönde bir fazla.', balanceNeutral: 'Hedef çizgisine yaklaşmak için bir sonraki hafta senin.',
  },
  en: {
    coachEyebrow: 'AI COACH', coachUnit: 'messages sent', coachAvg: 'word questions on average', coachFavorite: 'Your favourite topic', coachShare: 'of your messages',
    photosEyebrow: 'MEAL PHOTOS', photosLine: 'meals logged with a photo', photosNote: 'Every frame is a meal, every meal is data.',
    balanceEyebrow: 'CALORIE BALANCE', balanceUnit: 'kcal', balanceUnder: 'You stayed under your goal.', balanceOver: 'You went over your goal.', balanceFat: 'Roughly', balanceFatUnit: 'g of body fat',
    balanceGoodCut: 'A deficit that fits your goal.', balanceGoodGain: 'A surplus in the right direction for muscle.', balanceNeutral: 'Next week is your chance to get closer to the line.',
  },
  de: {
    coachEyebrow: 'KI-COACH', coachUnit: 'Nachrichten gesendet', coachAvg: 'Wörter pro Frage im Schnitt', coachFavorite: 'Dein Lieblingsthema', coachShare: 'deiner Nachrichten',
    photosEyebrow: 'MAHLZEITENFOTOS', photosLine: 'Mahlzeiten per Foto erfasst', photosNote: 'Jedes Bild ist eine Mahlzeit, jede Mahlzeit sind Daten.',
    balanceEyebrow: 'KALORIENBILANZ', balanceUnit: 'kcal', balanceUnder: 'Du bliebst unter deinem Ziel.', balanceOver: 'Du lagst über deinem Ziel.', balanceFat: 'Etwa', balanceFatUnit: 'g Körperfett',
    balanceGoodCut: 'Ein Defizit, das zu deinem Ziel passt.', balanceGoodGain: 'Ein Überschuss in die richtige Richtung für Muskeln.', balanceNeutral: 'Nächste Woche kommst du dem Ziel näher.',
  },
  fr: {
    coachEyebrow: 'COACH IA', coachUnit: 'messages envoyés', coachAvg: 'mots par question en moyenne', coachFavorite: 'Ton sujet préféré', coachShare: 'de tes messages',
    photosEyebrow: 'PHOTOS DE REPAS', photosLine: 'repas enregistrés en photo', photosNote: 'Chaque image est un repas, chaque repas une donnée.',
    balanceEyebrow: 'BILAN CALORIQUE', balanceUnit: 'kcal', balanceUnder: 'Tu es resté sous ton objectif.', balanceOver: 'Tu as dépassé ton objectif.', balanceFat: 'Environ', balanceFatUnit: 'g de graisse corporelle',
    balanceGoodCut: 'Un déficit en phase avec ton objectif.', balanceGoodGain: 'Un surplus dans le bon sens pour le muscle.', balanceNeutral: 'La semaine prochaine, rapproche-toi de la ligne.',
  },
  es: {
    coachEyebrow: 'COACH IA', coachUnit: 'mensajes enviados', coachAvg: 'palabras por pregunta de media', coachFavorite: 'Tu tema favorito', coachShare: 'de tus mensajes',
    photosEyebrow: 'FOTOS DE COMIDA', photosLine: 'comidas registradas con foto', photosNote: 'Cada imagen es una comida, cada comida son datos.',
    balanceEyebrow: 'BALANCE CALÓRICO', balanceUnit: 'kcal', balanceUnder: 'Te quedaste por debajo de tu objetivo.', balanceOver: 'Superaste tu objetivo.', balanceFat: 'Aproximadamente', balanceFatUnit: 'g de grasa corporal',
    balanceGoodCut: 'Un déficit acorde a tu objetivo.', balanceGoodGain: 'Un superávit en la dirección correcta para el músculo.', balanceNeutral: 'La próxima semana puedes acercarte a la línea.',
  },
};
