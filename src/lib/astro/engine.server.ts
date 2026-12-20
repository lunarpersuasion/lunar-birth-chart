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
 * Stand-in until Swiss Ephemeris is connected. Returns ONE FIXED SAMPLE CHART and
 * ignores its input, so nothing it returns can be mistaken for a calculation.
 */
const demonstrationEngine: EphemerisEngine = {
  info: {
    id: "demonstration",
    name: "Demonstration data (no astronomical engine connected)",
    isDemonstration: true,
  },
  async compute() {
    return {
      ayanamsha: null,
      ascendant: 98.4,
      bodies: {
        sun: { longitude: 76.2167, speed: 0.955 },
        moon: { longitude: 201.55, speed: 13.1 },
        mars: { longitude: 14.9, speed: 0.71 },
        mercury: { longitude: 84.05, speed: -0.42 },
        jupiter: { longitude: 312.75, speed: 0.08 },
        venus: { longitude: 41.2, speed: 1.19 },
        saturn: { longitude: 245.6, speed: -0.05 },
        rahu: { longitude: 172.35, speed: -0.053 },
      },
    };
  },
};

export function getEphemerisEngine(): EphemerisEngine {
  return demonstrationEngine;
}
