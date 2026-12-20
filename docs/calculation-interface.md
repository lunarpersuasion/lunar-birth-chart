# Calculation interface

The user interface never computes positions. It sends the birth form to the server and
draws whatever comes back.

```text
Birth form ──> calculateChart (server function, src/lib/chart.functions.ts)
                 1. resolveBirthPlace  city/region/country -> latitude, longitude, IANA time zone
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

## Fixed settings and conventions

- Sidereal zodiac, Lahiri ayanamsha, true node, whole sign houses.
- Unknown birth time: positions for local noon; no Ascendant, no houses.
- Combustion orbs from the Sun: Moon 12°, Mars 17°, Mercury 14° (12° retrograde),
  Jupiter 11°, Venus 10° (8° retrograde), Saturn 15°.
- Vimshottari: 120-year cycle, one dasha year = 365.25 days.

## Privacy

Birth details are used for the response only. Nothing is written to storage or logs.
