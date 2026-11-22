/* Grading on a 10-point scale, the way most Indian autonomous colleges do it. Shared by server and client. */

export const INTERNAL_MAX = 40;
export const EXTERNAL_MAX = 60;

const bands: [min: number, grade: string, points: number][] = [
  [90, "O", 10],
  [80, "A+", 9],
  [70, "A", 8],
  [60, "B+", 7],
  [50, "B", 6],
  [45, "C", 5],
  [40, "P", 4],
  [0, "F", 0],
];

export function grade(total: number) {
  const [, letter, points] = bands.find(([min]) => total >= min) ?? bands[bands.length - 1];
  return { letter, points };
}

/** Credit-weighted grade point average. Null if nothing is graded yet. */
export function gpa(rows: { credits: number; internal: number | null; external: number | null }[]) {
  const graded = rows.filter((r) => r.internal !== null && r.external !== null);
  if (graded.length === 0) return null;
  const credits = graded.reduce((n, r) => n + r.credits, 0);
  const weighted = graded.reduce((n, r) => n + r.credits * grade(r.internal! + r.external!).points, 0);
  return Math.round((weighted / credits) * 100) / 100;
}

/* Attendance arithmetic, the bit every student actually does in their head. */

/** Classes you must attend in a row to climb back to `min`. */
export function classesToRecover(attended: number, held: number, min = 0.75) {
  if (held === 0 || attended / held >= min) return 0;
  return Math.ceil((min * held - attended) / (1 - min));
}

/** Classes you can skip and still stay at or above `min`. */
export function classesYouCanMiss(attended: number, held: number, min = 0.75) {
  if (held === 0) return 0;
  return Math.max(0, Math.floor(attended / min - held));
}

export const pct = (attended: number, held: number) => (held === 0 ? 0 : (attended / held) * 100);
