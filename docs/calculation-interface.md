# Calculation interface

The user interface never computes positions. It sends the birth form to the server and
draws whatever comes back.

```text
Birth form ──> calculateChart (server function, src/lib/chart.functions.ts)
                 1. resolvePlaceById   selected place id    -> latitude, longitude, IANA time zone
                 2. computeChart       (src/lib/astro/chart.server.ts)
                      localToUtc       local clock time -> UT, historical offsets and DST
                      EphemerisEngine  UT + coordinates -> sidereal longitudes   <-- astronomy
                      buildChart       signs, houses, nakshatras, combustion, Vimshottari
               <── ChartResult
```

## computeChart(request, nowMs)

Input (`ChartRequest`, src/lib/astro/types.ts):

| Field | Meaning |
| --- | --- |
| `date` | Local birth date `{ year, month, day }` |
| `time` | Local 24-hour time `{ hour, minute }`, or `null` when unknown |
| `latitude`, `longitude` | Decimal degrees, north and east positive |
| `timeZone` | IANA zone of the birth place |
| `name`, `placeLabel` | Display only |

Output (`ChartResult`): engine info, fixed settings, resolved birth moment (UTC, offset,
Julian Day), Ascendant, nine planets with sign, degree, whole sign house, nakshatra, pada,
retrograde and combustion, and the Vimshottari Dasha.

## EphemerisEngine (src/lib/astro/engine.server.ts)

`compute({ julianDayUT, latitude, longitude })` returns `RawPositions`: sidereal Lahiri
longitudes and daily speeds for Sun to Saturn, the true node (Rahu) and the Ascendant.
Ketu is always Rahu + 180°.

`info.isDemonstration` must be `true` for any engine that is not verified astronomy. The
interface shows a demonstration banner whenever it is set.

### Connected engine: Swiss Ephemeris

- Swiss Ephemeris 2.10.03 (C library compiled to WebAssembly, npm `swisseph-wasm`) with its
  own planet and Moon data files for 1800–2400 CE. Licence: AGPL-3.0-or-later, so this whole
  project is AGPL and its source must be offered to visitors (`SOURCE_CODE_URL` in
  src/lib/site.ts).
- Calls: `swe_set_sid_mode(SE_SIDM_LAHIRI)`, `swe_calc_ut` with
  `SEFLG_SWIEPH | SEFLG_SPEED | SEFLG_SIDEREAL` for Sun to Saturn and `SE_TRUE_NODE`,
  `swe_houses_ex` (sidereal) for the Ascendant, `swe_get_ayanamsa_ut` for the ayanamsha.
- No fallback: if the library cannot start, or a date is outside the data files (where the
  library would switch to its lower-precision built-in ephemeris), the request fails.
- src/lib/astro/swisseph/core.ts talks to the library; runtime.server.ts loads its files.
  The data files are embedded by `bun scripts/build-ephemeris-data.mjs`.
- Verification: src/test/swisseph.test.ts compares positions with NASA JPL Horizons
  (apparent geocentric ecliptic longitude) for dates in 1944, 1985 and 2024 to within one
  arcsecond, and the Ascendant with an independent formula.

## Fixed settings and conventions

- Sidereal zodiac, Lahiri ayanamsha, true node, whole sign houses.
- Unknown birth time: positions for local noon; no Ascendant, no houses.
- Combustion orbs from the Sun: Moon 12°, Mars 17°, Mercury 14° (12° retrograde),
  Jupiter 11°, Venus 10° (8° retrograde), Saturn 15°.
- Vimshottari: 120-year cycle, one dasha year = 365.25 days.

## Privacy

Birth details are used for the response only. Nothing is written to storage or logs.
