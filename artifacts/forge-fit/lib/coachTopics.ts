import type { Language } from '@/lib/i18n';

export type TopicId = 'protein' | 'weight' | 'food' | 'training' | 'form' | 'recovery' | 'pain' | 'motivation' | 'supplement';

// Folded (lowercase, no accents) fragments in every app language. A message counts once for each topic it touches.
const KEYWORDS: Record<TopicId, string[]> = {
  protein: ['protein', 'proteine', 'proteina'],
  weight: ['kilo', 'zayifla', 'yag yak', 'yag oran', 'weight', 'lose fat', 'fat loss', 'lose weight', 'abnehm', 'gewicht', 'poids', 'maigr', 'peso', 'adelgaz', 'bajar de'],
  food: ['kalori', 'yemek', 'ogun', 'karbonhidrat', 'diyet', 'beslen', 'calorie', 'meal', 'diet', 'carb', 'food', 'kalorien', 'essen', 'ernahrung', 'mahlzeit', 'repas', 'alimentation', 'regime', 'comida', 'dieta', 'comer', 'caloria'],
  training: ['antrenman', 'program', 'tekrar', 'kas ', 'kaslar', 'workout', 'exercise', 'training', 'muscle', ' reps', 'ubung', 'entrainement', 'exercice', 'muscu', 'entrenamiento', 'ejercicio', 'musculo', 'rutina'],
  form: ['nasil yap', 'nasil yapil', 'how to', 'form ', 'duruş', 'durus', 'technik', 'technique', 'tecnica', 'comment faire', 'como hacer', 'wie mache'],
  recovery: ['uyku', 'dinlen', 'toparlan', 'sleep', 'rest day', 'recover', 'schlaf', 'erholung', 'sommeil', 'repos', 'recuper', 'sueno', 'descanso'],
  pain: ['agri', 'sakat', 'acit', 'pain', 'injur', 'hurt', 'schmerz', 'verletz', 'douleur', 'blessure', 'dolor', 'lesion'],
  motivation: ['motivasyon', 'vazgec', 'isteksiz', 'tembel', 'motivation', 'lazy', 'give up', 'mude', 'paresse', 'flemme', 'motivacion', 'pereza'],
  supplement: ['kreatin', 'creatin', 'whey', 'supplement', 'takviye', 'bcaa', 'vitamin', 'erganz', 'complement', 'suplement'],
};

export const TOPIC_NAMES: Record<TopicId, Record<Language, string>> = {
  protein: { tr: 'Protein', en: 'Protein', de: 'Protein', fr: 'Protéines', es: 'Proteína' },
  weight: { tr: 'Kilo ve yağ', en: 'Weight and fat', de: 'Gewicht und Fett', fr: 'Poids et graisse', es: 'Peso y grasa' },
  food: { tr: 'Beslenme', en: 'Nutrition', de: 'Ernährung', fr: 'Alimentation', es: 'Alimentación' },
  training: { tr: 'Antrenman', en: 'Training', de: 'Training', fr: 'Entraînement', es: 'Entrenamiento' },
  form: { tr: 'Hareket formu', en: 'Exercise form', de: 'Übungsausführung', fr: 'Technique', es: 'Técnica' },
  recovery: { tr: 'Uyku ve toparlanma', en: 'Sleep and recovery', de: 'Schlaf und Erholung', fr: 'Sommeil et récupération', es: 'Sueño y recuperación' },
  pain: { tr: 'Ağrı ve sakatlık', en: 'Aches and injuries', de: 'Schmerzen und Verletzungen', fr: 'Douleurs et blessures', es: 'Dolores y lesiones' },
  motivation: { tr: 'Motivasyon', en: 'Motivation', de: 'Motivation', fr: 'Motivation', es: 'Motivación' },
  supplement: { tr: 'Takviyeler', en: 'Supplements', de: 'Supplements', fr: 'Compléments', es: 'Suplementos' },
};

export const TOPIC_PERSONA: Record<TopicId, Record<Language, string>> = {
  protein: { tr: 'Protein Avcısı', en: 'The Protein Hunter', de: 'Der Protein-Jäger', fr: 'Le Chasseur de protéines', es: 'El Cazador de proteína' },
  weight: { tr: 'Terazi Takipçisi', en: 'The Scale Watcher', de: 'Der Waagen-Beobachter', fr: 'Le Gardien de la balance', es: 'El Vigilante de la báscula' },
  food: { tr: 'Tabak Stratejisti', en: 'The Plate Strategist', de: 'Der Teller-Stratege', fr: 'Le Stratège de l’assiette', es: 'El Estratega del plato' },
  training: { tr: 'Program Mimarı', en: 'The Program Architect', de: 'Der Programm-Architekt', fr: 'L’Architecte du programme', es: 'El Arquitecto del programa' },
  form: { tr: 'Form Titizi', en: 'The Form Perfectionist', de: 'Der Technik-Tüftler', fr: 'Le Perfectionniste de la forme', es: 'El Perfeccionista de la técnica' },
  recovery: { tr: 'Toparlanma Ustası', en: 'The Recovery Master', de: 'Der Erholungs-Meister', fr: 'Le Maître de la récup', es: 'El Maestro de la recuperación' },
  pain: { tr: 'Dikkatli Sporcu', en: 'The Careful Athlete', de: 'Der vorsichtige Athlet', fr: 'L’Athlète prudent', es: 'El Atleta cuidadoso' },
  motivation: { tr: 'Ateşleyici', en: 'The Spark Seeker', de: 'Der Funken-Sucher', fr: 'Le Chercheur d’étincelle', es: 'El Buscador de chispa' },
  supplement: { tr: 'Takviye Kâşifi', en: 'The Supplement Scout', de: 'Der Supplement-Scout', fr: 'L’Éclaireur de compléments', es: 'El Explorador de suplementos' },
};

function fold(text: string) {
  return ` ${text.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss')} `;
}

export type CoachAnalysis = { sent: number; avgWords: number; top: { id: TopicId; count: number }[] };

/** Counts which topics the user's questions touch and how long the questions run. */
export function analyzeCoachQuestions(texts: string[]): CoachAnalysis {
  const counts = new Map<TopicId, number>();
  let words = 0;
  texts.forEach((text) => {
    const folded = fold(text);
    words += text.trim().split(/\s+/).filter(Boolean).length;
    (Object.keys(KEYWORDS) as TopicId[]).forEach((id) => {
      if (KEYWORDS[id].some((word) => folded.includes(word))) counts.set(id, (counts.get(id) ?? 0) + 1);
    });
  });
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, count]) => ({ id, count }));
  return { sent: texts.length, avgWords: texts.length ? Math.round(words / texts.length) : 0, top };
}
