import type { Language } from '@/lib/i18n';

type Pack = {
  coachEyebrow: string; coachUnit: string; coachAvg: string; coachFavorite: string; coachShare: string;
  photosEyebrow: string; photosLine: string; photosNote: string;
  balanceEyebrow: string; balanceUnit: string; balanceUnder: string; balanceOver: string; balanceFat: string; balanceFatUnit: string;
  moodEyebrow: string; moodQuestion: string; moodLow: string; moodMid: string; moodHigh: string; moodDays: string; moodBest: string; moodWeak: string; moodDims: Record<'stress' | 'energy' | 'feeling' | 'day', string>;
  balanceGoodCut: string; balanceGoodGain: string; balanceNeutral: string;
};

export const EXTRA_COPY: Record<Language, Pack> = {
  tr: {
    moodEyebrow: 'RUH HALİ', moodQuestion: 'Bu hafta nasıldın?', moodLow: 'Zorlu bir hafta', moodMid: 'Dengeli bir hafta', moodHigh: 'Harika bir hafta', moodDays: 'gün check-in', moodBest: 'En iyi yanın', moodWeak: 'Seni en çok zorlayan', moodDims: {'stress': 'sakinlik', 'energy': 'enerji', 'feeling': 'iç huzur', 'day': 'günlerin'},
    coachEyebrow: 'AI KOÇ', coachUnit: 'mesaj yazdın', coachAvg: 'kelimelik sorular', coachFavorite: 'En çok sorduğun konu', coachShare: 'mesajlarının',
    photosEyebrow: 'YEMEK FOTOĞRAFI', photosLine: 'öğünü fotoğrafla kaydettin', photosNote: 'Her kare bir öğün, her öğün bir veri.',
    balanceEyebrow: 'KALORİ DENGESİ', balanceUnit: 'kcal', balanceUnder: 'Hedefinin altında kaldın.', balanceOver: 'Hedefinin üstüne çıktın.', balanceFat: 'Kabaca', balanceFatUnit: 'g yağ eşdeğeri',
    balanceGoodCut: 'Hedefine uygun bir açık.', balanceGoodGain: 'Kas için doğru yönde bir fazla.', balanceNeutral: 'Hedef çizgisine yaklaşmak için bir sonraki hafta senin.',
  },
  en: {
    moodEyebrow: 'MOOD', moodQuestion: 'How were you this week?', moodLow: 'A tough week', moodMid: 'A balanced week', moodHigh: 'A great week', moodDays: 'check-in days', moodBest: 'Your strongest side', moodWeak: 'What weighed on you most', moodDims: {'stress': 'calm', 'energy': 'energy', 'feeling': 'mood', 'day': 'your days'},
    coachEyebrow: 'AI COACH', coachUnit: 'messages sent', coachAvg: 'word questions on average', coachFavorite: 'Your favourite topic', coachShare: 'of your messages',
    photosEyebrow: 'MEAL PHOTOS', photosLine: 'meals logged with a photo', photosNote: 'Every frame is a meal, every meal is data.',
    balanceEyebrow: 'CALORIE BALANCE', balanceUnit: 'kcal', balanceUnder: 'You stayed under your goal.', balanceOver: 'You went over your goal.', balanceFat: 'Roughly', balanceFatUnit: 'g of body fat',
    balanceGoodCut: 'A deficit that fits your goal.', balanceGoodGain: 'A surplus in the right direction for muscle.', balanceNeutral: 'Next week is your chance to get closer to the line.',
  },
  de: {
    moodEyebrow: 'STIMMUNG', moodQuestion: 'Wie ging es dir diese Woche?', moodLow: 'Eine harte Woche', moodMid: 'Eine ausgeglichene Woche', moodHigh: 'Eine großartige Woche', moodDays: 'Check-in-Tage', moodBest: 'Deine stärkste Seite', moodWeak: 'Was dich am meisten belastet hat', moodDims: {'stress': 'Ruhe', 'energy': 'Energie', 'feeling': 'Stimmung', 'day': 'deine Tage'},
    coachEyebrow: 'KI-COACH', coachUnit: 'Nachrichten gesendet', coachAvg: 'Wörter pro Frage im Schnitt', coachFavorite: 'Dein Lieblingsthema', coachShare: 'deiner Nachrichten',
    photosEyebrow: 'MAHLZEITENFOTOS', photosLine: 'Mahlzeiten per Foto erfasst', photosNote: 'Jedes Bild ist eine Mahlzeit, jede Mahlzeit sind Daten.',
    balanceEyebrow: 'KALORIENBILANZ', balanceUnit: 'kcal', balanceUnder: 'Du bliebst unter deinem Ziel.', balanceOver: 'Du lagst über deinem Ziel.', balanceFat: 'Etwa', balanceFatUnit: 'g Körperfett',
    balanceGoodCut: 'Ein Defizit, das zu deinem Ziel passt.', balanceGoodGain: 'Ein Überschuss in die richtige Richtung für Muskeln.', balanceNeutral: 'Nächste Woche kommst du dem Ziel näher.',
  },
  fr: {
    moodEyebrow: 'HUMEUR', moodQuestion: 'Comment était ta semaine ?', moodLow: 'Une semaine difficile', moodMid: 'Une semaine équilibrée', moodHigh: 'Une super semaine', moodDays: 'jours de bilan', moodBest: 'Ton point fort', moodWeak: 'Ce qui t’a le plus pesé', moodDims: {'stress': 'le calme', 'energy': 'l’énergie', 'feeling': 'le moral', 'day': 'tes journées'},
    coachEyebrow: 'COACH IA', coachUnit: 'messages envoyés', coachAvg: 'mots par question en moyenne', coachFavorite: 'Ton sujet préféré', coachShare: 'de tes messages',
    photosEyebrow: 'PHOTOS DE REPAS', photosLine: 'repas enregistrés en photo', photosNote: 'Chaque image est un repas, chaque repas une donnée.',
    balanceEyebrow: 'BILAN CALORIQUE', balanceUnit: 'kcal', balanceUnder: 'Tu es resté sous ton objectif.', balanceOver: 'Tu as dépassé ton objectif.', balanceFat: 'Environ', balanceFatUnit: 'g de graisse corporelle',
    balanceGoodCut: 'Un déficit en phase avec ton objectif.', balanceGoodGain: 'Un surplus dans le bon sens pour le muscle.', balanceNeutral: 'La semaine prochaine, rapproche-toi de la ligne.',
  },
  es: {
    moodEyebrow: 'ÁNIMO', moodQuestion: '¿Cómo estuviste esta semana?', moodLow: 'Una semana dura', moodMid: 'Una semana equilibrada', moodHigh: 'Una gran semana', moodDays: 'días de registro', moodBest: 'Tu punto fuerte', moodWeak: 'Lo que más te pesó', moodDims: {'stress': 'la calma', 'energy': 'la energía', 'feeling': 'el ánimo', 'day': 'tus días'},
    coachEyebrow: 'COACH IA', coachUnit: 'mensajes enviados', coachAvg: 'palabras por pregunta de media', coachFavorite: 'Tu tema favorito', coachShare: 'de tus mensajes',
    photosEyebrow: 'FOTOS DE COMIDA', photosLine: 'comidas registradas con foto', photosNote: 'Cada imagen es una comida, cada comida son datos.',
    balanceEyebrow: 'BALANCE CALÓRICO', balanceUnit: 'kcal', balanceUnder: 'Te quedaste por debajo de tu objetivo.', balanceOver: 'Superaste tu objetivo.', balanceFat: 'Aproximadamente', balanceFatUnit: 'g de grasa corporal',
    balanceGoodCut: 'Un déficit acorde a tu objetivo.', balanceGoodGain: 'Un superávit en la dirección correcta para el músculo.', balanceNeutral: 'La próxima semana puedes acercarte a la línea.',
  },
};
