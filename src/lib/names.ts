const TITLES = /^(dr|prof|mr|mrs|ms)\.?$/i;

/** "Dr. Lakshmi Narayanan" → ["Lakshmi", "Narayanan"] */
const parts = (name: string) => name.trim().split(/\s+/).filter((p) => !TITLES.test(p));

/** The name to greet someone by: "Dr. Lakshmi Narayanan" → "Lakshmi". */
export function firstName(name: string) {
  return parts(name)[0] ?? name;
}

/** "Dr. Lakshmi Narayanan" → "LN" */
export function initials(name: string) {
  const p = parts(name);
  if (p.length === 0) return "?";
  return ((p[0][0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
