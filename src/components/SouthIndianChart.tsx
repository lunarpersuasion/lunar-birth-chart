import { PLANET_ABBR, signAt } from "@/lib/astro/constants";
import { formatDms } from "@/lib/astro/derive";
import type { ChartResult } from "@/lib/astro/types";

/** Fixed South Indian layout: sign index -> [column, row] on a 4 × 4 grid. Pisces is top left. */
const CELL: ReadonlyArray<readonly [number, number]> = [
  [2, 1], // Aries
  [3, 1], // Taurus
  [4, 1], // Gemini
  [4, 2], // Cancer
  [4, 3], // Leo
  [4, 4], // Virgo
  [3, 4], // Libra
  [2, 4], // Scorpio
  [1, 4], // Sagittarius
  [1, 3], // Capricorn
  [1, 2], // Aquarius
  [1, 1], // Pisces
];

export function SouthIndianChart({ chart }: { chart: ChartResult }) {
  const asc = chart.ascendant;

  return (
    <div
      role="img"
      aria-label="South Indian birth chart"
      className="mx-auto grid aspect-square w-full max-w-[34rem] grid-cols-4 grid-rows-4 border-2 border-primary bg-card"
    >
      {CELL.map(([col, row], sign) => {
        const planets = chart.planets.filter((p) => p.sign === sign);
        const isAsc = asc?.sign === sign;
        const house = asc ? ((sign - asc.sign + 12) % 12) + 1 : null;
        return (
          <div
            key={sign}
            data-testid={`sign-${signAt(sign).name}`}
            style={{ gridColumn: col, gridRow: row }}
            className={`relative flex min-h-0 min-w-0 flex-col overflow-hidden border border-primary/60 p-1 sm:p-2 ${isAsc ? "bg-gold-soft" : ""}`}
          >
            {isAsc ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 10 10"
                className="absolute left-0 top-0 size-5 text-gold-deep sm:size-7"
              >
                <line x1="0" y1="10" x2="10" y2="0" stroke="currentColor" strokeWidth="0.8" />
              </svg>
            ) : null}
            <div className="flex items-baseline justify-between gap-1 text-[0.6rem] font-medium uppercase tracking-wider text-muted-foreground sm:text-[0.7rem]">
              <span className={`truncate ${isAsc ? "pl-4 sm:pl-6" : ""}`}>{signAt(sign).name}</span>
              {house !== null ? <span className="shrink-0 text-gold-deep">{house}</span> : null}
            </div>
            <ul className="mt-0.5 space-y-px text-[0.68rem] leading-tight sm:text-sm sm:leading-snug">
              {isAsc && asc ? (
                <li className="font-semibold text-gold-deep">
                  Asc <span className="tabular-nums">{formatDms(asc.degreeInSign, false)}</span>
                </li>
              ) : null}
              {planets.map((p) => (
                <li key={p.id} className="whitespace-nowrap">
                  <span className="font-semibold">{PLANET_ABBR[p.id]}</span>
                  {p.retrograde ? <span className="text-gold-deep"> ℞</span> : null}{" "}
                  <span className="tabular-nums">{formatDms(p.degreeInSign, false)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div
        style={{ gridColumn: "2 / span 2", gridRow: "2 / span 2" }}
        className="flex flex-col items-center justify-center gap-1 p-3 text-center"
      >
        <p className="font-display font-normal uppercase text-xl sm:text-2xl">
          {chart.birth.name ?? "Rasi Chart"}
        </p>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {chart.birth.name ? "Rasi · " : ""}Lahiri
        </p>
        {chart.engine.isDemonstration ? (
          <p className="mt-2 border border-destructive px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-widest text-destructive sm:text-xs">
            Demonstration data
          </p>
        ) : null}
        {!asc ? (
          <p className="mt-1 text-xs text-muted-foreground">Ascendant not shown: birth time unknown</p>
        ) : null}
      </div>
    </div>
  );
}
