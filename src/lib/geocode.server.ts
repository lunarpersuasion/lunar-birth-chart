import { isValidTimeZone } from "./astro/time";

/**
 * Birth place lookup: city + region + country -> coordinates and IANA time zone.
 * Uses the Open-Meteo geocoding service (GeoNames data, CC BY 4.0). No key needed.
 */

export interface ResolvedPlace {
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export type PlaceLookup =
  | { ok: true; place: ResolvedPlace }
  | { ok: false; field: "city" | "region" | "country" | "form"; message: string };

const COUNTRY_ALIASES: Record<string, string> = {
  usa: "US",
  us: "US",
  america: "US",
  "united states of america": "US",
  uk: "GB",
  britain: "GB",
  "great britain": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "northern ireland": "GB",
  uae: "AE",
  holland: "NL",
  "the netherlands": "NL",
  turkey: "TR",
  "czech republic": "CZ",
  burma: "MM",
  "ivory coast": "CI",
  "south korea": "KR",
  "north korea": "KP",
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

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.,']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

let countryIndex: Map<string, string> | null = null;

function countryCodeFor(input: string): string | null {
  const key = normalize(input);
  const alias = COUNTRY_ALIASES[key];
  if (alias) return alias;
  if (!countryIndex) {
    const index = new Map<string, string>();
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of letters) {
      for (const b of letters) {
        const code = a + b;
        let name: string | undefined;
        try {
          name = names.of(code);
        } catch {
          name = undefined;
        }
        if (name && name !== code && !/unknown/i.test(name)) index.set(normalize(name), code);
      }
    }
    countryIndex = index;
  }
  const byName = countryIndex.get(key);
  if (byName) return byName;
  if (/^[a-z]{2}$/.test(key) && [...countryIndex.values()].includes(key.toUpperCase())) {
    return key.toUpperCase();
  }
  return null;
}

interface Candidate {
  name?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  population?: number;
  country?: string;
  admin1?: string;
}

export async function resolveBirthPlace(input: {
  city: string;
  region: string;
  country: string;
}): Promise<PlaceLookup> {
  const code = countryCodeFor(input.country);
  if (!code) {
    return {
      ok: false,
      field: "country",
      message: "We couldn't recognise that country. Please check the spelling.",
    };
  }

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", input.city.trim());
  url.searchParams.set("count", "50");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  url.searchParams.set("countryCode", code);

  let candidates: Candidate[];
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = (await res.json()) as { results?: Candidate[] };
    candidates = body.results ?? [];
  } catch {
    return {
      ok: false,
      field: "form",
      message: "The place lookup is not responding right now. Please try again in a moment.",
    };
  }

  const usable = candidates.filter(
    (c) =>
      typeof c.latitude === "number" &&
      typeof c.longitude === "number" &&
      typeof c.timezone === "string" &&
      isValidTimeZone(c.timezone),
  );
  if (usable.length === 0) {
    return {
      ok: false,
      field: "city",
      message: "We couldn't find that city in that country. Try the nearest larger town.",
    };
  }

  const regionKey = normalize(input.region);
  const regionFull = (code === "US" && US_STATES[regionKey]) || regionKey;
  const cityKey = normalize(input.city);
  const byPopulation = (a: Candidate, b: Candidate) => (b.population ?? 0) - (a.population ?? 0);

  const exactName = usable.filter((c) => normalize(c.name ?? "") === cityKey);
  const pool = exactName.length > 0 ? exactName : usable;
  const exactRegion = pool.filter((c) => normalize(c.admin1 ?? "") === regionFull);
  // "Virginia" must not match "West Virginia": loose matching only when nothing matches exactly.
  const inRegion =
    exactRegion.length > 0
      ? exactRegion
      : pool.filter((c) => {
          const admin = normalize(c.admin1 ?? "");
          return admin !== "" && (admin.includes(regionFull) || regionFull.includes(admin));
        });

  let chosen: Candidate | undefined = inRegion.sort(byPopulation)[0];
  if (!chosen) {
    const regions = [...new Set(pool.map((c) => c.admin1).filter((r): r is string => !!r))];
    // Small countries and city-states have no meaningful region: accept a single clear match.
    const regionIsPlaceItself =
      regionFull === cityKey || regionFull === normalize(pool[0]?.country ?? "");
    if (regions.length <= 1 && (regionIsPlaceItself || regions.length === 0)) {
      chosen = pool.sort(byPopulation)[0];
    } else {
      return {
        ok: false,
        field: "region",
        message: `We found ${input.city.trim()} in: ${regions.slice(0, 6).join(", ")}. Please check the state or region.`,
      };
    }
  }
  if (!chosen || chosen.latitude === undefined || chosen.longitude === undefined || !chosen.timezone) {
    return { ok: false, field: "city", message: "We couldn't find that birth place." };
  }

  return {
    ok: true,
    place: {
      label: [chosen.name, chosen.admin1, chosen.country].filter(Boolean).join(", "),
      latitude: chosen.latitude,
      longitude: chosen.longitude,
      timeZone: chosen.timezone,
    },
  };
}
