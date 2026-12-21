declare module "swisseph-wasm/wasm/swisseph.js" {
  const factory: (config: Record<string, unknown>) => Promise<unknown>;
  export default factory;
}
declare module "*.wasm?module" {
  const module: WebAssembly.Module;
  export default module;
}
