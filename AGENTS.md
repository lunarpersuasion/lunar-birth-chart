<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Sitemap paths derive from the router using src/lib/sitemap.ts; every route sets staticData.sitemap explicitly. Why: public pages stay discoverable without including non-page endpoints.

- Planetary positions come only from an `EphemerisEngine` (src/lib/astro/engine.server.ts), called on the server; UI and derivation code never compute or approximate positions. Why: accuracy and a swappable engine.
- Any engine that is not verified astronomy sets `isDemonstration: true`, and the UI must label its results. Why: sample data must never pass as a real chart.
- Derivations from longitudes (houses, nakshatras, combustion, dasha) are pure functions in src/lib/astro with tests in src/test/astro.test.ts. Why: rules stay checkable without an engine.
- Birth details are never written to storage or logs. Why: visitors' data is not kept without an explicit request.
- Keep docs/calculation-interface.md in step with src/lib/astro/types.ts. Why: it is the documented backend contract.
- The engine is Swiss Ephemeris under AGPL-3.0-or-later: the whole project is AGPL, the footer keeps the licence notice and source link (src/lib/site.ts), and no proprietary-only code may be added. Why: owner chose the free licence.
- No fallback engine: if Swiss Ephemeris cannot start or a date is outside its data files, the request fails. Why: never substitute lower-precision positions silently.
- The WebAssembly file is imported as `*.wasm?module` for the published server (see the plugin in vite.config.ts) and compiled from disk only in dev; ephemeris data is the generated base64 module, loaded lazily. Why: the published server cannot compile WebAssembly from bytes or read files.
- The birth form sends only the identifier of a place picked from the lookup (src/lib/geocode.server.ts); the server fetches coordinates and time zone for it and never accepts them from the browser. Why: unverified text or client-supplied coordinates must not reach a chart.
