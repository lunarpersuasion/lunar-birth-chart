import type { PlanetId } from "./constants";

/**
 * Calculation interface between the app and the astronomical engine.
 * Full description: docs/calculation-interface.md
 */

/** What the backend needs to compute a chart. Coordinates and time zone are already resolved. */
export interface ChartRequest {
  name: string | null;
  /** Civil (local) birth date at the birth place. */
  date: { year: number; month: number; day: number };
  /** Local clock time in 24-hour form, or null when the birth time is unknown. */
  time: { hour: number; minute: number } | null;
  /** Decimal degrees, north positive. */
  latitude: number;
  /** Decimal degrees, east positive. */
  longitude: number;
  /** IANA time zone of the birth place, e.g. "America/Chicago". */
  timeZone: string;
  placeLabel: string;
}

/** What an ephemeris engine returns: sidereal (Lahiri) ecliptic longitudes in degrees. */
export interface RawPositions {
  /** Lahiri ayanamsha in degrees for the moment, or null if the engine does not report it. */
  ayanamsha: number | null;
  ascendant: number;
  /** Rahu is the true node; Ketu is always derived as Rahu + 180°. */
  bodies: Record<Exclude<PlanetId, "ketu">, { longitude: number; speed: number }>;
}

export interface EngineInfo {
  id: string;
  name: string;
  /** True when positions are NOT real astronomy. The UI must label such results. */
  isDemonstration: boolean;
}

export interface PlanetPosition {
  id: PlanetId;
  longitude: number;
  sign: number;
  degreeInSign: number;
  /** Whole sign house, or null when the birth time is unknown. */
  house: number | null;
  nakshatra: number;
  pada: number;
  retrograde: boolean;
  /** Null for the Sun, Rahu and Ketu, which cannot be combust. */
  combust: boolean | null;
}

export interface DashaPeriod {
  lord: PlanetId;
  /** ISO 8601 instants (UTC). */
  start: string;
  end: string;
}

export interface DashaResult {
  /** Convention used to turn dasha years into days. */
  yearLengthDays: number;
  birthLord: PlanetId;
  /** Portion of the birth Mahadasha still to run at birth. */
  balance: { years: number; months: number; days: number; totalYears: number };
  /** Nine Mahadashas from the birth dasha onward. The first one starts before birth. */
  mahadashas: DashaPeriod[];
  currentMahadasha: DashaPeriod | null;
  /** Antardashas of the current Mahadasha. */
  antardashas: DashaPeriod[];
  currentAntardasha: DashaPeriod | null;
}

export type LocalTimeStatus = "ok" | "ambiguous" | "nonexistent";

export interface ChartResult {
  engine: EngineInfo;
  settings: {
    zodiac: "sidereal";
    ayanamsha: "lahiri";
    nodes: "true";
    houses: "whole-sign";
    ayanamshaDegrees: number | null;
  };
  birth: {
    name: string | null;
    date: { year: number; month: number; day: number };
    time: { hour: number; minute: number } | null;
    timeKnown: boolean;
    /** "ambiguous": the clock time occurred twice (clocks set back). "nonexistent": it was skipped. */
    timeStatus: LocalTimeStatus;
    placeLabel: string;
    latitude: number;
    longitude: number;
    timeZone: string;
    utcOffsetSeconds: number;
    daylightTime: boolean;
    utc: string;
    julianDayUT: number;
  };
  /** Null when the birth time is unknown. */
  ascendant: {
    longitude: number;
    sign: number;
    degreeInSign: number;
    nakshatra: number;
    pada: number;
  } | null;
  planets: PlanetPosition[];
  dasha: DashaResult;
}
