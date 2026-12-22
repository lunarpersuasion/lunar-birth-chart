// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { createRequire } from "node:module";

import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const require = createRequire(import.meta.url);

// Swiss Ephemeris ships as a WebAssembly file. The first server build step cannot read
// one, so `*.wasm?module` imports are left in place (by absolute path) for the final
// server bundling step, which packages them as WebAssembly modules.
const keepWasmModuleImports = {
  name: "keep-wasm-module-imports",
  enforce: "pre" as const,
  resolveId(id: string) {
    if (!id.endsWith(".wasm?module") || id.startsWith("/")) return null;
    return { id: `${require.resolve(id.slice(0, -"?module".length))}?module`, external: true };
  },
};

export default defineConfig({
  vite: { plugins: [keepWasmModuleImports] },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
