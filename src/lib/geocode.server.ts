import {
  isUsablePlace,
  placeLabel,
  splitPlaceQuery,
  toPlaceSuggestions,
  type PlaceCandidate,
  type PlaceSuggestion,
} from "./places";

/**
 * Birth place lookup with the Open-Meteo geocoding service (GeoNames data, CC BY 4.0).
 * No key needed. Two steps: search by name for the dropdown, then fetch the chosen place
 * by its identifier so coordinates and time zone always come from the service, never
 * from the browser.
 */

const BASE = "https://geocoding-api.open-meteo.com/v1";
const UNAVAILABLE = "The place lookup is not responding right now. Please try again in a moment.";

export interface ResolvedPlace {
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export type PlaceSearch =
  | { ok: true; suggestions: PlaceSuggestion[] }
  | { ok: false; message: string };

export type PlaceLookup =
  | { ok: true; place: ResolvedPlace }
  | { ok: false; field: "place" | "form"; message: string };

export async function searchPlaces(query: string): Promise<PlaceSearch> {
  const { name, qualifiers } = splitPlaceQuery(query);
  if (name.length < 2) return { ok: true, suggestions: [] };

  const url = new URL(`${BASE}/search`);
  url.searchParams.set("name", name);
  // A region or country typed after a comma is applied here, so fetch a wider set first.
  url.searchParams.set("count", qualifiers.length > 0 ? "100" : "20");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = (await res.json()) as { results?: PlaceCandidate[] };
    return { ok: true, suggestions: toPlaceSuggestions(body.results ?? [], qualifiers, name) };
  } catch {
    return { ok: false, message: UNAVAILABLE };
  }
}

export async function resolvePlaceById(id: number): Promise<PlaceLookup> {
  const url = new URL(`${BASE}/get`);
  url.searchParams.set("id", String(id));
  url.searchParams.set("language", "en");

  let candidate: PlaceCandidate;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.status === 400 || res.status === 404) {
      return {
        ok: false,
        field: "place",
        message: "We couldn't confirm that location. Please search for it and select it again.",
      };
    }
    if (!res.ok) throw new Error(`status ${res.status}`);
    candidate = (await res.json()) as PlaceCandidate;
  } catch {
    return { ok: false, field: "form", message: UNAVAILABLE };
  }

  if (!isUsablePlace(candidate)) {
    return {
      ok: false,
      field: "place",
      message: "That location has no usable time zone. Please choose the nearest larger town.",
    };
  }
  return {
    ok: true,
    place: {
      label: placeLabel(candidate),
      latitude: candidate.latitude,
      longitude: candidate.longitude,
      timeZone: candidate.timezone,
    },
  };
}
