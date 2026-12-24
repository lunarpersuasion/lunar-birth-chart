import { isValidTimeZone } from "./astro/time";

/**
 * Turning place-lookup results into dropdown suggestions. Pure and client-safe;
 * the lookup itself is in geocode.server.ts.
 */

/** One row of the Open-Meteo geocoding response (GeoNames data). */
export interface PlaceCandidate {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  country?: string;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  /** GeoNames feature code; "PPL…" marks cities, towns and villages. */
  feature_code?: string;
}

/** What the form shows and sends back: an identifier, never coordinates. */
export interface PlaceSuggestion {
  id: number;
  /** City or town. */
  name: string;
  /** Region and country, e.g. "Alabama, United States". */
  detail: string;
  /** Full text, e.g. "Birmingham, Alabama, United States". */
  label: string;
}

const COUNTRY_ALIASES: Record<string, string> = {
  usa: "us",
  america: "us",
  "united states of america": "us",
  uk: "gb",
  britain: "gb",
  "great britain": "gb",
  uae: "ae",
  holland: "nl",
};

const US_STATES: Record<string, string> = {
  al: "alabama", ak: "alaska", az: "arizona", ar: "arkansas", ca: "california",
  co: "colorado", ct: "connecticut", de: "delaware", fl: "florida", ga: "georgia",
  hi: "hawaii", id: "idaho", il: "illinois", in: "indiana", ia: "iowa", ks: "kansas",
  ky: "kentucky", la: "louisiana", me: "maine", md: "maryland", ma: "massachusetts",
  mi: "michigan", mn: "minnesota", ms: "mississippi", mo: "missouri", mt: "montana",
  ne: "nebraska", nv: "nevada", nh: "new hampshire", nj: "new jersey", nm: "new mexico",
  ny: "new york", nc: "north carolina", nd: "north dakota", oh: "ohio", ok: "oklahoma",
  or: "oregon", pa: "pennsylvania", ri: "rhode island", sc: "south carolina",
  sd: "south dakota", tn: "tennessee", tx: "texas", ut: "utah", vt: "vermont",
  va: "virginia", wa: "washington", wv: "west virginia", wi: "wisconsin", wy: "wyoming",
  dc: "district of columbia",
};

export function normalizePlaceText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Birmingham, Alabama, USA" -> name "Birmingham", qualifiers ["alabama", "usa"]. */
export function splitPlaceQuery(query: string): { name: string; qualifiers: string[] } {
  const [first = "", ...rest] = query.split(",");
  return {
    name: first.replace(/\s+/g, " ").trim(),
    qualifiers: rest.map(normalizePlaceText).filter((part) => part !== ""),
  };
}

export function isUsablePlace(
  c: PlaceCandidate,
): c is PlaceCandidate & { id: number; name: string; latitude: number; longitude: number; timezone: string } {
  return (
    typeof c.id === "number" &&
    typeof c.name === "string" &&
    c.name !== "" &&
    typeof c.latitude === "number" &&
    typeof c.longitude === "number" &&
    typeof c.timezone === "string" &&
    isValidTimeZone(c.timezone)
  );
}

function narrow(pool: PlaceCandidate[], qualifier: string): PlaceCandidate[] {
  const code = COUNTRY_ALIASES[qualifier];
  const state = US_STATES[qualifier];
  const fields = (c: PlaceCandidate) =>
    [c.admin1, c.admin2, c.country].map((v) => normalizePlaceText(v ?? "")).filter((v) => v !== "");
  const exact = pool.filter((c) => {
    const cc = (c.country_code ?? "").toLowerCase();
    if (cc !== "" && (cc === code || cc === qualifier)) return true;
    if (state && cc === "us" && normalizePlaceText(c.admin1 ?? "") === state) return true;
    return fields(c).includes(qualifier);
  });
  // "Virginia" must not match "West Virginia": partial matching only while nothing matches exactly.
  if (exact.length > 0) return exact;
  return pool.filter((c) => fields(c).some((v) => v.includes(qualifier)));
}

export function placeLabel(c: PlaceCandidate): string {
  const parts = [c.name, c.admin1, c.country].filter((p): p is string => !!p);
  return parts.filter((p, i) => p !== parts[i - 1]).join(", ");
}

/**
 * Keeps the lookup's own order (best match first), keeps only settlements with coordinates
 * and a valid time zone, applies anything typed after a comma, and tells same-named places apart.
 */
export function toPlaceSuggestions(
  candidates: PlaceCandidate[],
  qualifiers: string[],
  typedName = "",
  limit = 8,
): PlaceSuggestion[] {
  // The lookup also returns airports, parks, dams and the like; a birth place is a settlement.
  let pool = candidates.filter(
    (c) => isUsablePlace(c) && (c.feature_code === undefined || c.feature_code.startsWith("PPL")),
  );
  // Places matched only through an old or alternative name go after those matching by name.
  const typed = normalizePlaceText(typedName);
  if (typed !== "") {
    const byName = (c: PlaceCandidate) => normalizePlaceText(c.name ?? "").includes(typed);
    pool = [...pool.filter(byName), ...pool.filter((c) => !byName(c))];
  }
  for (const q of qualifiers) pool = narrow(pool, q);

  const counts = new Map<string, number>();
  for (const c of pool) counts.set(placeLabel(c), (counts.get(placeLabel(c)) ?? 0) + 1);

  const seen = new Set<string>();
  const out: PlaceSuggestion[] = [];
  for (const c of pool) {
    if (!isUsablePlace(c)) continue;
    const ambiguous = (counts.get(placeLabel(c)) ?? 0) > 1 && !!c.admin2;
    const tail = [ambiguous ? c.admin2 : undefined, c.admin1, c.country].filter(
      (p): p is string => !!p,
    );
    const detail = tail.filter((p, i) => p !== tail[i - 1] && !(i === 0 && p === c.name)).join(", ");
    const label = detail ? `${c.name}, ${detail}` : c.name;
    if (seen.has(label)) continue;
    seen.add(label);
    out.push({ id: c.id, name: c.name, detail, label });
    if (out.length >= limit) break;
  }
  return out;
}
