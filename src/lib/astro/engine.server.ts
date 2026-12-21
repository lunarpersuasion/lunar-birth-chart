import { computeRawPositions } from "./swisseph/core";
import { getSwissEph } from "./swisseph/runtime.server";
import type { EngineInfo, RawPositions } from "./types";

/**
 * The only place planetary positions may come from.
 *
 * An engine receives a moment and a place and returns sidereal (Lahiri) longitudes,
 * the true lunar node and the Ascendant. Everything else in the app is derived from
 * that. An engine that is not verified astronomy MUST set isDemonstration: true.
 */
export interface EphemerisEngine {
  info: EngineInfo;
  compute(input: {
    julianDayUT: number;
    latitude: number;
    longitude: number;
  }): Promise<RawPositions>;
}

/**
 * Swiss Ephemeris 2.10.03 with its own data files (1800–2400 CE), used under the AGPL.
 * Checked against NASA JPL Horizons in src/test/swisseph.test.ts.
 * If it cannot start or the date is not covered it throws: there is no fallback engine.
 */
const swissEphemerisEngine: EphemerisEngine = {
  info: {
    id: "swisseph",
    name: "Swiss Ephemeris 2.10.03",
    isDemonstration: false,
  },
  async compute(input) {
    return computeRawPositions(await getSwissEph(), input);
  },
};

export function getEphemerisEngine(): EphemerisEngine {
  return swissEphemerisEngine;
}
