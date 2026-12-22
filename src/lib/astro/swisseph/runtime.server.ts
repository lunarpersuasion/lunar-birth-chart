import sweFactory from "swisseph-wasm/wasm/swisseph.js";

import { instantiateSwissEph, type SweModule } from "./core";

// Holds the started library only (a finished value, the same for every request),
// never the pending start: a promise must not be shared between requests.
let started: SweModule | undefined;

/**
 * The published server may only run WebAssembly that was bundled as a module at build
 * time, while the local dev server (Node) cannot import one, so it compiles the file.
 */
async function loadWasm(): Promise<WebAssembly.Module> {
  if (import.meta.env.DEV) {
    const { createRequire } = await import("node:module");
    const { readFile } = await import("node:fs/promises");
    const path = createRequire(import.meta.url).resolve("swisseph-wasm/wasm/swisseph.wasm");
    return WebAssembly.compile(await readFile(path));
  }
  return (await import("swisseph-wasm/wasm/swisseph.wasm?module")).default;
}

export async function getSwissEph(): Promise<SweModule> {
  if (started) return started;
  const [wasmModule, { EPHE_DATA_BASE64, EPHE_DATA_BYTES }] = await Promise.all([
    loadWasm(),
    import("./ephe-data.generated"),
  ]);
  const bytes = Uint8Array.from(atob(EPHE_DATA_BASE64), (c) => c.charCodeAt(0));
  if (bytes.byteLength !== EPHE_DATA_BYTES) throw new Error("Ephemeris data is incomplete.");
  const module = await instantiateSwissEph(sweFactory, wasmModule, bytes.buffer);
  started = module;
  return module;
}
