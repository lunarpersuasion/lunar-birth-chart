# Lunar Persuasion Vedic Birth Chart Calculator

A sidereal Vedic birth chart calculator: Lahiri ayanamsha, true Rahu and Ketu,
whole sign houses, nakshatras and padas, combustion, and Vimshottari Dasha,
drawn as a traditional South Indian chart.

Planetary positions are calculated on the server by Swiss Ephemeris. Birth
details are not stored.

Copyright (C) 2027 Lunar Persuasion Publishing LLC.

Public source code:
https://github.com/lunarpersuasion/Lunar-Persuasion-Vedic-Calculator

## Licence

This project is free software under the GNU Affero General Public License,
version 3 or later. See [LICENSE](LICENSE) for the full text and
[NOTICE](NOTICE) for third-party copyright notices, including the Swiss
Ephemeris notice and the address of its source code.

## Development

```sh
bun install
bun run dev
bunx vitest run
```

The backend calculation interface is documented in
[docs/calculation-interface.md](docs/calculation-interface.md).
