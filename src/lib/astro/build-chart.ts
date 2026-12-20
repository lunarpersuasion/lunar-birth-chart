import { COMBUSTION_ORBS, PLANET_IDS } from "./constants";
import { vimshottari } from "./dasha";
import {
  angularSeparation,
  degreeInSign,
  nakshatraOf,
  norm360,
  signIndex,
  wholeSignHouse,
} from "./derive";
import type { ChartResult, EngineInfo, PlanetPosition, RawPositions } from "./types";

/**
 * Turns engine longitudes into the full chart: signs, whole sign houses, nakshatras,
 * retrograde and combustion flags, and the Vimshottari Dasha. No astronomy here.
 */
export function buildChart(args: {
  raw: RawPositions;
  engine: EngineInfo;
  birth: ChartResult["birth"];
  birthUtcMs: number;
  nowMs: number;
}): ChartResult {
  const { raw, engine, birth } = args;
  const ascSign = signIndex(raw.ascendant);
  const sunLon = raw.bodies.sun.longitude;

  const planets: PlanetPosition[] = PLANET_IDS.map((id) => {
    const source =
      id === "ketu"
        ? { longitude: raw.bodies.rahu.longitude + 180, speed: raw.bodies.rahu.speed }
        : raw.bodies[id];
    const longitude = norm360(source.longitude);
    const sign = signIndex(longitude);
    const nak = nakshatraOf(longitude);
    const retrograde = id !== "sun" && id !== "moon" && source.speed < 0;
    const orb = COMBUSTION_ORBS[id];
    return {
      id,
      longitude,
      sign,
      degreeInSign: degreeInSign(longitude),
      house: birth.timeKnown ? wholeSignHouse(sign, ascSign) : null,
      nakshatra: nak.index,
      pada: nak.pada,
      retrograde,
      combust: orb
        ? angularSeparation(longitude, sunLon) <= (retrograde ? orb.retrograde : orb.direct)
        : null,
    };
  });

  const ascNak = nakshatraOf(raw.ascendant);
  return {
    engine,
    settings: {
      zodiac: "sidereal",
      ayanamsha: "lahiri",
      nodes: "true",
      houses: "whole-sign",
      ayanamshaDegrees: raw.ayanamsha,
    },
    birth,
    ascendant: birth.timeKnown
      ? {
          longitude: norm360(raw.ascendant),
          sign: ascSign,
          degreeInSign: degreeInSign(raw.ascendant),
          nakshatra: ascNak.index,
          pada: ascNak.pada,
        }
      : null,
    planets,
    dasha: vimshottari(raw.bodies.moon.longitude, args.birthUtcMs, args.nowMs),
  };
}
