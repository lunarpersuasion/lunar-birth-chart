/** Fixed reference tables for sidereal Vedic astrology. No astronomy happens here. */

export const PLANET_IDS = [
  "sun",
  "moon",
  "mars",
  "mercury",
  "jupiter",
  "venus",
  "saturn",
  "rahu",
  "ketu",
] as const;
export type PlanetId = (typeof PLANET_IDS)[number];

export const PLANET_NAMES: Record<PlanetId, string> = {
  sun: "Sun",
  moon: "Moon",
  mars: "Mars",
  mercury: "Mercury",
  jupiter: "Jupiter",
  venus: "Venus",
  saturn: "Saturn",
  rahu: "Rahu",
  ketu: "Ketu",
};

export const PLANET_ABBR: Record<PlanetId, string> = {
  sun: "Su",
  moon: "Mo",
  mars: "Ma",
  mercury: "Me",
  jupiter: "Ju",
  venus: "Ve",
  saturn: "Sa",
  rahu: "Ra",
  ketu: "Ke",
};

export const SIGNS = [
  { name: "Aries", sanskrit: "Mesha" },
  { name: "Taurus", sanskrit: "Vrishabha" },
  { name: "Gemini", sanskrit: "Mithuna" },
  { name: "Cancer", sanskrit: "Karka" },
  { name: "Leo", sanskrit: "Simha" },
  { name: "Virgo", sanskrit: "Kanya" },
  { name: "Libra", sanskrit: "Tula" },
  { name: "Scorpio", sanskrit: "Vrishchika" },
  { name: "Sagittarius", sanskrit: "Dhanu" },
  { name: "Capricorn", sanskrit: "Makara" },
  { name: "Aquarius", sanskrit: "Kumbha" },
  { name: "Pisces", sanskrit: "Meena" },
] as const;

export const NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
] as const;

/** Vimshottari order and lengths in years (total 120). Ashwini starts with Ketu. */
export const DASHA_ORDER: ReadonlyArray<{ lord: PlanetId; years: number }> = [
  { lord: "ketu", years: 7 },
  { lord: "venus", years: 20 },
  { lord: "sun", years: 6 },
  { lord: "moon", years: 10 },
  { lord: "mars", years: 7 },
  { lord: "rahu", years: 18 },
  { lord: "jupiter", years: 16 },
  { lord: "saturn", years: 19 },
  { lord: "mercury", years: 17 },
];

/**
 * Combustion orbs in degrees from the Sun (Surya Siddhanta values).
 * Mercury and Venus use the narrower orb when retrograde.
 */
export const COMBUSTION_ORBS: Partial<Record<PlanetId, { direct: number; retrograde: number }>> = {
  moon: { direct: 12, retrograde: 12 },
  mars: { direct: 17, retrograde: 17 },
  mercury: { direct: 14, retrograde: 12 },
  jupiter: { direct: 11, retrograde: 11 },
  venus: { direct: 10, retrograde: 8 },
  saturn: { direct: 15, retrograde: 15 },
};

export function signAt(index: number) {
  const sign = SIGNS[((index % 12) + 12) % 12];
  if (!sign) throw new Error(`Invalid sign index ${index}`);
  return sign;
}

export function nakshatraAt(index: number): string {
  const name = NAKSHATRAS[((index % 27) + 27) % 27];
  if (!name) throw new Error(`Invalid nakshatra index ${index}`);
  return name;
}
