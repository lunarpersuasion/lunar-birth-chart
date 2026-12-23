import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import sweFactory from "swisseph-wasm/wasm/swisseph.js";
import { beforeAll, describe, expect, it } from "vitest";

import { computeChart } from "@/lib/astro/chart.server";
import { angularSeparation, norm360 } from "@/lib/astro/derive";
import {
  computeRawPositions,
  instantiateSwissEph,
  lahiriAyanamsha,
  longitudeOf,
  sweVersion,
  type SweBody,
  type SweModule,
} from "@/lib/astro/swisseph/core";
import { julianDay } from "@/lib/astro/time";

const ARCSECOND = 1 / 3600;
const require = createRequire(import.meta.url);

/**
 * Reference: NASA JPL Horizons, geocentric apparent ecliptic longitude of date
 * (observer table, quantity 31), retrieved 21 Dec 2026. Independent of Swiss Ephemeris.
 */
const HORIZONS: ReadonlyArray<{ label: string; jd: number; lon: Record<string, number> }> = [
  {
    label: "31 May 1944 06:00 UT",
    jd: 2431241.75,
    lon: {
      sun: 69.6477741, moon: 173.2237792, mercury: 45.2216502, venus: 62.3183897,
      mars: 125.0102805, jupiter: 140.3564387, saturn: 87.4165904,
    },
  },
  {
    label: "4 Jul 1985 19:30 UT",
    jd: 2446251.3125,
    lon: {
      sun: 102.7439011, moon: 312.3834654, mercury: 127.3165176, venus: 58.3745117,
      mars: 106.7598376, jupiter: 315.5834783, saturn: 231.8202103,
    },
  },
  {
    label: "1 Jan 2024 00:00 UT",
    jd: 2460310.5,
    lon: {
      sun: 280.0389812, moon: 155.9921866, mercury: 262.2816922, venus: 242.6122975,
      mars: 267.3083422, jupiter: 35.5823812, saturn: 333.243533,
    },
  },
];

let swe: SweModule;

beforeAll(async () => {
  const wasm = await WebAssembly.compile(
    readFileSync(require.resolve("swisseph-wasm/wasm/swisseph.wasm")),
  );
  const file = readFileSync(require.resolve("swisseph-wasm/wasm/swisseph.data"));
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  swe = await instantiateSwissEph(sweFactory, wasm, data as ArrayBuffer);
});

describe("Swiss Ephemeris engine", () => {
  it("is Swiss Ephemeris 2.10.03", () => {
    expect(sweVersion(swe)).toBe("2.10.03");
  });

  for (const ref of HORIZONS) {
    it(`matches JPL Horizons within one arcsecond on ${ref.label}`, () => {
      for (const [body, expected] of Object.entries(ref.lon)) {
        const { longitude } = longitudeOf(swe, ref.jd, body as SweBody, "tropical");
        expect(angularSeparation(longitude, expected), body).toBeLessThan(ARCSECOND);
      }
    });
  }

  it("uses the Lahiri ayanamsha: 23°39′ in mid-1985 and 23°51′ at the start of 2000", () => {
    expect(lahiriAyanamsha(swe, 2446251.3125)).toBeCloseTo(23 + 39.3 / 60, 2);
    expect(lahiriAyanamsha(swe, 2451544.5)).toBeCloseTo(23 + 51.4 / 60, 2);
  });

  it("returns sidereal longitudes: tropical minus the ayanamsha", () => {
    const jd = 2446251.3125;
    const raw = computeRawPositions(swe, { julianDayUT: jd, latitude: 30.26715, longitude: -97.74306 });
    for (const body of ["sun", "moon", "saturn", "rahu"] as const) {
      const tropical = longitudeOf(swe, jd, body, "tropical").longitude;
      const expected = norm360(tropical - (raw.ayanamsha ?? NaN));
      // Within 20″: the library removes nutation from sidereal positions.
      expect(angularSeparation(raw.bodies[body].longitude, expected), body).toBeLessThan(20 * ARCSECOND);
    }
  });

  it("gives the true node, moving backwards and within 2° of the mean node", () => {
    const jd = 2446251.3125;
    const node = longitudeOf(swe, jd, "rahu", "tropical");
    const T = (jd - 2451545) / 36525;
    const meanNode = norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
    expect(node.speed).toBeLessThan(0);
    expect(angularSeparation(node.longitude, meanNode)).toBeLessThan(2);
    expect(angularSeparation(node.longitude, meanNode)).toBeGreaterThan(0.01);
  });

  it("computes the Ascendant for the birth place (independent formula, within 1′)", () => {
    const jd = 2446251.3125;
    const lat = 30.26715;
    const lon = -97.74306;
    const raw = computeRawPositions(swe, { julianDayUT: jd, latitude: lat, longitude: lon });
    const rad = Math.PI / 180;
    const T = (jd - 2451545) / 36525;
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T;
    const ramc = norm360(gmst + lon) * rad;
    const eps = (23.4392911 - 0.0130042 * T) * rad;
    const tropicalAsc = norm360(
      Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * rad) * Math.sin(eps))) / rad,
    );
    const expected = norm360(tropicalAsc - (raw.ayanamsha ?? NaN));
    expect(angularSeparation(raw.ascendant, expected)).toBeLessThan(1 / 60);
  });

  it("refuses dates outside the Swiss Ephemeris data files instead of falling back", () => {
    expect(() => longitudeOf(swe, julianDay(Date.UTC(1500, 0, 1)), "moon", "sidereal")).toThrow();
  });
});

describe("Chart from the connected engine", () => {
  it("is not demonstration data and places Austin, 4 Jul 1985 2:30 PM correctly", async () => {
    // Runs the real server path, including loading the engine's files.
    const chart = await computeChart(
      {
        name: null,
        date: { year: 1985, month: 7, day: 4 },
        time: { hour: 14, minute: 30 },
        latitude: 30.26715,
        longitude: -97.74306,
        timeZone: "America/Chicago",
        placeLabel: "Austin, Texas, United States",
      },
      Date.UTC(2026, 11, 21),
    );
    expect(chart.engine.isDemonstration).toBe(false);
    const get = (id: string) => chart.planets.find((p) => p.id === id)!;
    expect(get("sun").sign).toBe(2); // Gemini
    expect(get("moon").sign).toBe(9); // Capricorn
    expect(chart.ascendant?.sign).toBe(6); // Libra
    expect(get("moon").nakshatra).toBe(21); // Shravana
    expect(get("jupiter").retrograde).toBe(true);
    expect(get("ketu").longitude).toBeCloseTo(norm360(get("rahu").longitude + 180), 9);
    expect(chart.dasha.birthLord).toBe("moon");
  });
});
