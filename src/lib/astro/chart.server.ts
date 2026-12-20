import { buildChart } from "./build-chart";
import { getEphemerisEngine } from "./engine.server";
import { julianDay, localToUtc } from "./time";
import type { ChartRequest, ChartResult } from "./types";

/**
 * Backend calculation entry point: birth date, birth time and coordinates in,
 * complete chart out. See docs/calculation-interface.md.
 * Nothing here stores or logs the request.
 */
export async function computeChart(request: ChartRequest, nowMs: number): Promise<ChartResult> {
  const timeKnown = request.time !== null;
  // With no birth time, local noon is used so the day's positions are as close as possible.
  const clock = request.time ?? { hour: 12, minute: 0 };
  const local = localToUtc(request.timeZone, { ...request.date, ...clock });
  const jd = julianDay(local.utcMs);

  const engine = getEphemerisEngine();
  const raw = await engine.compute({
    julianDayUT: jd,
    latitude: request.latitude,
    longitude: request.longitude,
  });

  return buildChart({
    raw,
    engine: engine.info,
    birthUtcMs: local.utcMs,
    nowMs,
    birth: {
      name: request.name,
      date: request.date,
      time: request.time,
      timeKnown,
      timeStatus: timeKnown ? local.status : "ok",
      placeLabel: request.placeLabel,
      latitude: request.latitude,
      longitude: request.longitude,
      timeZone: request.timeZone,
      utcOffsetSeconds: local.offsetSeconds,
      daylightTime: local.daylightTime,
      utc: new Date(local.utcMs).toISOString(),
      julianDayUT: jd,
    },
  });
}
