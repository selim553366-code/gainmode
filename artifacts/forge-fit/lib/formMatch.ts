/** Finds an exercise name inside a chat message without any AI call. */

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export type ExerciseNames = Array<[key: string, names: string[]]>;

/** The longest exercise name found in the text wins, so "incline dumbbell press" beats "press". */
export function matchExercise(text: string, entries: ExerciseNames): string | null {
  const hay = ` ${fold(text)} `;
  if (hay.trim().length < 3) return null;
  let best: { key: string; len: number } | null = null;
  for (const [key, names] of entries) {
    for (const name of names) {
      const n = fold(name);
      if (n.length < 4) continue;
      if (hay.includes(` ${n} `) || hay.includes(` ${n}s `) || hay.includes(` ${n}i `) || hay.includes(` ${n}u `)) {
        if (!best || n.length > best.len) best = { key, len: n.length };
      }
    }
  }
  return best ? best.key : null;
}
