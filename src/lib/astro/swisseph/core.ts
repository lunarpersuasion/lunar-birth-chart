import type { RawPositions } from "../types";

/**
 * Swiss Ephemeris (the C library compiled to WebAssembly) behind a small typed surface.
 * This file only talks to the library; loading its files is done by the caller, so the
 * same code runs on the server and in tests.
 */

/** The parts of the compiled library this app uses. */
export interface SweModule {
  ccall(name: string, returnType: string | null, argTypes: string[], args: unknown[]): unknown;
  _malloc(bytes: number): number;
  _free(pointer: number): void;
  HEAPF64: Float64Array;
  UTF8ToString(pointer: number): string;
}

type SweFactory = (config: Record<string, unknown>) => Promise<unknown>;

// Swiss Ephemeris constants (swephexp.h).
const SE_SUN = 0;
const SE_MOON = 1;
const SE_MERCURY = 2;
const SE_VENUS = 3;
const SE_MARS = 4;
const SE_JUPITER = 5;
const SE_SATURN = 6;
const SE_TRUE_NODE = 11;
const SEFLG_SWIEPH = 2;
const SEFLG_SPEED = 256;
const SEFLG_SIDEREAL = 65536;
const SE_SIDM_LAHIRI = 1;
const WHOLE_SIGN = "W".charCodeAt(0);

export const SWE_BODIES = {
  sun: SE_SUN,
  moon: SE_MOON,
  mars: SE_MARS,
  mercury: SE_MERCURY,
  jupiter: SE_JUPITER,
  venus: SE_VENUS,
  saturn: SE_SATURN,
  rahu: SE_TRUE_NODE,
} as const;
export type SweBody = keyof typeof SWE_BODIES;

/** Starts the library from its compiled code and its ephemeris data files. */
export async function instantiateSwissEph(
  factory: SweFactory,
  wasmModule: WebAssembly.Module,
  ephemerisData: ArrayBuffer,
): Promise<SweModule> {
  let fail: (error: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => {
    fail = reject;
  });
  const started = factory({
    instantiateWasm: (imports: WebAssembly.Imports, receive: (i: WebAssembly.Instance) => void) => {
      WebAssembly.instantiate(wasmModule, imports).then(receive, (e: unknown) =>
        fail(new Error(`Swiss Ephemeris failed to start: ${String(e)}`)),
      );
      return {};
    },
    getPreloadedPackage: () => ephemerisData,
    locateFile: (path: string) => path,
  });
  const module = (await Promise.race([started, failed])) as SweModule;
  module.ccall("swe_set_ephe_path", "string", ["string"], ["sweph"]);
  module.ccall("swe_set_sid_mode", null, ["number", "number", "number"], [SE_SIDM_LAHIRI, 0, 0]);
  return module;
}

export function sweVersion(module: SweModule): string {
  const buffer = module._malloc(256);
  try {
    return String(module.ccall("swe_version", "string", ["number"], [buffer]));
  } finally {
    module._free(buffer);
  }
}

/**
 * Geocentric apparent ecliptic longitude and daily speed of a body, in degrees.
 * Refuses any result that did not come from the Swiss Ephemeris data files, so the
 * library's lower-precision built-in fallback is never used silently.
 */
export function longitudeOf(
  module: SweModule,
  julianDayUT: number,
  body: SweBody,
  zodiac: "sidereal" | "tropical",
): { longitude: number; speed: number } {
  const flags = SEFLG_SWIEPH | SEFLG_SPEED | (zodiac === "sidereal" ? SEFLG_SIDEREAL : 0);
  const xx = module._malloc(6 * 8);
  const serr = module._malloc(256);
  try {
    const ret = Number(
      module.ccall(
        "swe_calc_ut",
        "number",
        ["number", "number", "number", "number", "number"],
        [julianDayUT, SWE_BODIES[body], flags, xx, serr],
      ),
    );
    if (ret < 0) throw new Error(`Swiss Ephemeris: ${module.UTF8ToString(serr)}`);
    if ((ret & SEFLG_SWIEPH) === 0) {
      throw new Error("Swiss Ephemeris data files do not cover this date.");
    }
    const longitude = module.HEAPF64[xx >> 3];
    const speed = module.HEAPF64[(xx >> 3) + 3];
    if (longitude === undefined || speed === undefined || !Number.isFinite(longitude)) {
      throw new Error("Swiss Ephemeris returned no position.");
    }
    return { longitude, speed };
  } finally {
    module._free(xx);
    module._free(serr);
  }
}

/** Sidereal (Lahiri) Ascendant in degrees for a moment and place. */
export function siderealAscendant(
  module: SweModule,
  julianDayUT: number,
  latitude: number,
  longitude: number,
): number {
  const cusps = module._malloc(13 * 8);
  const ascmc = module._malloc(10 * 8);
  try {
    const ret = Number(
      module.ccall(
        "swe_houses_ex",
        "number",
        ["number", "number", "number", "number", "number", "number", "number"],
        [julianDayUT, SEFLG_SIDEREAL, latitude, longitude, WHOLE_SIGN, cusps, ascmc],
      ),
    );
    const ascendant = module.HEAPF64[ascmc >> 3];
    if (ret < 0 || ascendant === undefined || !Number.isFinite(ascendant)) {
      throw new Error("Swiss Ephemeris could not compute the Ascendant.");
    }
    return ascendant;
  } finally {
    module._free(cusps);
    module._free(ascmc);
  }
}

/** Lahiri ayanamsha in degrees. */
export function lahiriAyanamsha(module: SweModule, julianDayUT: number): number {
  return Number(module.ccall("swe_get_ayanamsa_ut", "number", ["number"], [julianDayUT]));
}

/** Everything the chart needs from the ephemeris: sidereal Lahiri, true node. */
export function computeRawPositions(
  module: SweModule,
  input: { julianDayUT: number; latitude: number; longitude: number },
): RawPositions {
  const at = (body: SweBody) => longitudeOf(module, input.julianDayUT, body, "sidereal");
  return {
    ayanamsha: lahiriAyanamsha(module, input.julianDayUT),
    ascendant: siderealAscendant(module, input.julianDayUT, input.latitude, input.longitude),
    bodies: {
      sun: at("sun"),
      moon: at("moon"),
      mars: at("mars"),
      mercury: at("mercury"),
      jupiter: at("jupiter"),
      venus: at("venus"),
      saturn: at("saturn"),
      rahu: at("rahu"),
    },
  };
}
