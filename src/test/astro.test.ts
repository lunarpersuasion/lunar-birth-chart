import { describe, expect, it } from "vitest";

import { buildChart } from "@/lib/astro/build-chart";
import { vimshottari } from "@/lib/astro/dasha";
import { nakshatraOf, wholeSignHouse } from "@/lib/astro/derive";
import { julianDay, localToUtc } from "@/lib/astro/time";
import type { ChartResult, RawPositions } from "@/lib/astro/types";

const YEAR_MS = 365.25 * 86_400_000;
const birthMs = Date.UTC(2000, 0, 1);

describe("Vimshottari Dasha", () => {
  it("starts with Ketu and a full 7 years when the Moon is at the start of Ashwini", () => {
    const d = vimshottari(0, birthMs, birthMs);
    expect(d.birthLord).toBe("ketu");
    expect(d.balance.totalYears).toBeCloseTo(7, 9);
    expect(d.mahadashas.map((m) => m.lord)).toEqual([
      "ketu", "venus", "sun", "moon", "mars", "rahu", "jupiter", "saturn", "mercury",
    ]);
  });

  it("gives half of Venus's 20 years when the Moon is halfway through Bharani", () => {
    const d = vimshottari(20, birthMs, birthMs);
    expect(d.birthLord).toBe("venus");
    expect(d.balance).toMatchObject({ years: 10, months: 0, days: 0 });
    expect(Date.parse(d.mahadashas[0]!.start)).toBeCloseTo(birthMs - 10 * YEAR_MS, -2);
  });

  it("finds the current Mahadasha and Antardasha", () => {
    const d = vimshottari(0, birthMs, birthMs + 8 * YEAR_MS);
    expect(d.currentMahadasha?.lord).toBe("venus");
    expect(d.currentAntardasha?.lord).toBe("venus");
    const first = d.antardashas[0]!;
    expect((Date.parse(first.end) - Date.parse(first.start)) / YEAR_MS).toBeCloseTo(400 / 120, 6);
    expect(d.antardashas.at(-1)!.end).toBe(d.currentMahadasha!.end);
  });
});

describe("Nakshatra, pada and whole sign houses", () => {
  it("places 40° at the start of Rohini, pada 1", () => {
    expect(nakshatraOf(40.0001)).toMatchObject({ index: 3, pada: 1 });
  });
  it("places 359.9° in Revati, pada 4", () => {
    expect(nakshatraOf(359.9)).toMatchObject({ index: 26, pada: 4 });
  });
  it("counts houses from the Ascendant's sign", () => {
    expect(wholeSignHouse(3, 3)).toBe(1);
    expect(wholeSignHouse(2, 3)).toBe(12);
    expect(wholeSignHouse(9, 3)).toBe(7);
  });
});

describe("Historical time zones", () => {
  it("uses daylight time for Chicago in July 1985", () => {
    const r = localToUtc("America/Chicago", { year: 1985, month: 7, day: 4, hour: 14, minute: 30 });
    expect(r.offsetSeconds).toBe(-5 * 3600);
    expect(r.daylightTime).toBe(true);
    expect(new Date(r.utcMs).toISOString()).toBe("1985-07-04T19:30:00.000Z");
  });
  it("uses standard time for Chicago in January 1985", () => {
    const r = localToUtc("America/Chicago", { year: 1985, month: 1, day: 4, hour: 14, minute: 30 });
    expect(r.offsetSeconds).toBe(-6 * 3600);
    expect(r.daylightTime).toBe(false);
  });
  it("uses India's wartime +06:30 in 1943", () => {
    const r = localToUtc("Asia/Kolkata", { year: 1943, month: 6, day: 1, hour: 12, minute: 0 });
    expect(r.offsetSeconds).toBe(6.5 * 3600);
  });
  it("flags clock times that were skipped or repeated", () => {
    expect(
      localToUtc("America/Chicago", { year: 2021, month: 3, day: 14, hour: 2, minute: 30 }).status,
    ).toBe("nonexistent");
    expect(
      localToUtc("America/Chicago", { year: 2021, month: 11, day: 7, hour: 1, minute: 30 }).status,
    ).toBe("ambiguous");
  });
  it("converts to Julian Day", () => {
    expect(julianDay(Date.UTC(2000, 0, 1, 12))).toBe(2451545);
  });
});

describe("Chart assembly", () => {
  const raw: RawPositions = {
    ayanamsha: null,
    ascendant: 95,
    bodies: {
      sun: { longitude: 100, speed: 1 },
      moon: { longitude: 200, speed: 13 },
      mars: { longitude: 130, speed: 0.5 },
      mercury: { longitude: 113, speed: -0.3 },
      jupiter: { longitude: 110, speed: 0.1 },
      venus: { longitude: 109, speed: -0.2 },
      saturn: { longitude: 300, speed: -0.05 },
      rahu: { longitude: 10, speed: -0.05 },
    },
  };
  const birth: ChartResult["birth"] = {
    name: null,
    date: { year: 2000, month: 1, day: 1 },
    time: { hour: 0, minute: 0 },
    timeKnown: true,
    timeStatus: "ok",
    placeLabel: "Test",
    latitude: 0,
    longitude: 0,
    timeZone: "UTC",
    utcOffsetSeconds: 0,
    daylightTime: false,
    utc: new Date(birthMs).toISOString(),
    julianDayUT: julianDay(birthMs),
  };
  const engine = { id: "t", name: "t", isDemonstration: true };
  const chart = buildChart({ raw, engine, birth, birthUtcMs: birthMs, nowMs: birthMs });
  const get = (id: string) => chart.planets.find((p) => p.id === id)!;

  it("puts Ketu exactly opposite Rahu", () => {
    expect(get("ketu").longitude).toBeCloseTo(190, 9);
  });
  it("applies combustion orbs, narrower for retrograde Mercury and Venus", () => {
    expect(get("jupiter").combust).toBe(true); // 10° < 11°
    expect(get("mercury").combust).toBe(false); // 13° retrograde, orb 12°
    expect(get("venus").combust).toBe(false); // 9° retrograde, orb 8°
    expect(get("mars").combust).toBe(false);
    expect(get("sun").combust).toBeNull();
    expect(get("rahu").combust).toBeNull();
  });
  it("marks retrograde from speed and assigns whole sign houses", () => {
    expect(get("saturn").retrograde).toBe(true);
    expect(get("mars").retrograde).toBe(false);
    expect(get("sun").house).toBe(1);
    expect(get("moon").house).toBe(4);
  });
  it("omits Ascendant and houses when the birth time is unknown", () => {
    const c = buildChart({
      raw, engine, birthUtcMs: birthMs, nowMs: birthMs,
      birth: { ...birth, time: null, timeKnown: false },
    });
    expect(c.ascendant).toBeNull();
    expect(c.planets.every((p) => p.house === null)).toBe(true);
  });
});
