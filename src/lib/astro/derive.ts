/** Pure derivations from sidereal longitudes. The longitudes themselves come from the engine. */

export const NAKSHATRA_SPAN = 360 / 27;

export function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function signIndex(longitude: number): number {
  return Math.floor(norm360(longitude) / 30) % 12;
}

export function degreeInSign(longitude: number): number {
  return norm360(longitude) % 30;
}

export function nakshatraOf(longitude: number): { index: number; pada: number; fraction: number } {
  const lon = norm360(longitude);
  const index = Math.floor(lon / NAKSHATRA_SPAN) % 27;
  const within = lon - index * NAKSHATRA_SPAN;
  const pada = Math.min(4, Math.floor(within / (NAKSHATRA_SPAN / 4)) + 1);
  return { index, pada, fraction: within / NAKSHATRA_SPAN };
}

/** Whole sign houses: the Ascendant's sign is house 1, the next sign house 2, and so on. */
export function wholeSignHouse(sign: number, ascendantSign: number): number {
  return ((sign - ascendantSign + 12) % 12) + 1;
}

export function angularSeparation(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

/** Formats a degree within a sign (0–30) as 08°24′15″, rounded down to the arcsecond. */
export function formatDms(degrees: number, withSeconds = true): string {
  const totalSeconds = Math.floor(Math.max(0, degrees) * 3600 + 1e-6);
  const d = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return withSeconds ? `${pad(d)}°${pad(m)}′${pad(s)}″` : `${pad(d)}°${pad(m)}′`;
}
