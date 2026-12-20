import type { LocalTimeStatus } from "./types";

/**
 * Local civil time -> Universal Time using the IANA time zone database built into
 * the runtime, which carries historical offsets and daylight saving rules.
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** Offset from UTC in seconds (east positive) that applied in the zone at the given instant. */
export function utcOffsetSeconds(timeZone: string, utcMs: number): number {
  const parts: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(new Date(utcMs))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  const wall = Date.UTC(
    parts["year"] ?? 0,
    (parts["month"] ?? 1) - 1,
    parts["day"] ?? 1,
    parts["hour"] ?? 0,
    parts["minute"] ?? 0,
    parts["second"] ?? 0,
  );
  return Math.round((wall - Math.floor(utcMs / 1000) * 1000) / 1000);
}

export interface LocalToUtcResult {
  utcMs: number;
  offsetSeconds: number;
  status: LocalTimeStatus;
  daylightTime: boolean;
}

export function localToUtc(
  timeZone: string,
  local: { year: number; month: number; day: number; hour: number; minute: number },
): LocalToUtcResult {
  const wallMs = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
  const day = 86_400_000;
  const before = utcOffsetSeconds(timeZone, wallMs - day);
  const after = utcOffsetSeconds(timeZone, wallMs + day);
  const valid = [...new Set([before, after])]
    .filter((o) => utcOffsetSeconds(timeZone, wallMs - o * 1000) === o)
    .sort((a, b) => b - a);

  let offsetSeconds: number;
  let status: LocalTimeStatus = "ok";
  const firstValid = valid[0];
  if (firstValid === undefined) {
    // The clock skipped this time (start of daylight saving): read it with the earlier offset.
    offsetSeconds = before;
    status = "nonexistent";
  } else {
    offsetSeconds = firstValid;
    if (valid.length > 1) status = "ambiguous";
  }

  const jan = utcOffsetSeconds(timeZone, Date.UTC(local.year, 0, 15));
  const jul = utcOffsetSeconds(timeZone, Date.UTC(local.year, 6, 15));
  const standard = Math.min(jan, jul);

  return {
    utcMs: wallMs - offsetSeconds * 1000,
    offsetSeconds,
    status,
    daylightTime: offsetSeconds > standard,
  };
}

/** Julian Day (UT) for a UTC instant in milliseconds. */
export function julianDay(utcMs: number): number {
  return utcMs / 86_400_000 + 2_440_587.5;
}

export function formatUtcOffset(seconds: number): string {
  const sign = seconds < 0 ? "−" : "+";
  const abs = Math.abs(seconds);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `UTC${sign}${pad(h)}:${pad(m)}${s ? `:${pad(s)}` : ""}`;
}
