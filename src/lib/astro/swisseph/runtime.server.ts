import sweFactory from "swisseph-wasm/wasm/swisseph.js";
import wasmModule from "swisseph-wasm/wasm/swisseph.wasm?module";

import { instantiateSwissEph, type SweModule } from "./core";

// Holds the started library only (a finished value, the same for every request),
// never the pending start: a promise must not be shared between requests.
let started: SweModule | undefined;

export async function getSwissEph(): Promise<SweModule> {
  if (started) return started;
  const { EPHE_DATA_BASE64, EPHE_DATA_BYTES } = await import("./ephe-data.generated");
  const bytes = Uint8Array.from(atob(EPHE_DATA_BASE64), (c) => c.charCodeAt(0));
  if (bytes.byteLength !== EPHE_DATA_BYTES) throw new Error("Ephemeris data is incomplete.");
  const module = await instantiateSwissEph(sweFactory, wasmModule, bytes.buffer);
  started = module;
  return module;
}
