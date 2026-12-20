import { DASHA_ORDER, type PlanetId } from "./constants";
import { nakshatraOf } from "./derive";
import type { DashaPeriod, DashaResult } from "./types";

/** One dasha year is taken as 365.25 days. */
export const DASHA_YEAR_DAYS = 365.25;
const YEAR_MS = DASHA_YEAR_DAYS * 86_400_000;

function orderAt(index: number) {
  const entry = DASHA_ORDER[((index % 9) + 9) % 9];
  if (!entry) throw new Error("Invalid dasha index");
  return entry;
}

function period(lord: PlanetId, startMs: number, endMs: number): DashaPeriod {
  return { lord, start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString() };
}

function contains(p: DashaPeriod, ms: number): boolean {
  return ms >= Date.parse(p.start) && ms < Date.parse(p.end);
}

/**
 * Vimshottari Dasha from the Moon's sidereal longitude at birth.
 * The birth Mahadasha belongs to the lord of the Moon's nakshatra, and the part
 * of the nakshatra the Moon has yet to cross gives the balance left at birth.
 */
export function vimshottari(moonLongitude: number, birthMs: number, nowMs: number): DashaResult {
  const { index, fraction } = nakshatraOf(moonLongitude);
  const startIndex = index % 9;
  const first = orderAt(startIndex);
  const balanceYears = (1 - fraction) * first.years;

  const mahadashas: DashaPeriod[] = [];
  let cursor = birthMs - fraction * first.years * YEAR_MS;
  for (let i = 0; i < 9; i++) {
    const entry = orderAt(startIndex + i);
    const end = cursor + entry.years * YEAR_MS;
    mahadashas.push(period(entry.lord, cursor, end));
    cursor = end;
  }

  const currentIdx = mahadashas.findIndex((m) => contains(m, nowMs));
  const currentMahadasha = mahadashas[currentIdx] ?? null;

  const antardashas: DashaPeriod[] = [];
  if (currentMahadasha) {
    const maha = orderAt(startIndex + currentIdx);
    let c = Date.parse(currentMahadasha.start);
    for (let j = 0; j < 9; j++) {
      const sub = orderAt(startIndex + currentIdx + j);
      const end = c + ((maha.years * sub.years) / 120) * YEAR_MS;
      antardashas.push(period(sub.lord, c, end));
      c = end;
    }
  }
  const currentAntardasha = antardashas.find((a) => contains(a, nowMs)) ?? null;

  const years = Math.floor(balanceYears + 1e-9);
  const monthsFloat = (balanceYears - years) * 12;
  const months = Math.floor(monthsFloat + 1e-9);
  const days = Math.floor((monthsFloat - months) * 30 + 1e-6);

  return {
    yearLengthDays: DASHA_YEAR_DAYS,
    birthLord: first.lord,
    balance: { years, months, days, totalYears: balanceYears },
    mahadashas,
    currentMahadasha,
    antardashas,
    currentAntardasha,
  };
}
