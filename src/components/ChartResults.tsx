import { SouthIndianChart } from "@/components/SouthIndianChart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLANET_NAMES, nakshatraAt, signAt } from "@/lib/astro/constants";
import { formatDms } from "@/lib/astro/derive";
import { formatUtcOffset } from "@/lib/astro/time";
import type { ChartResult, DashaPeriod } from "@/lib/astro/types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fmtDate = (iso: string) => dateFmt.format(new Date(iso));

function fmtCoord(value: number, pos: string, neg: string) {
  return `${Math.abs(value).toFixed(4)}° ${value >= 0 ? pos : neg}`;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="font-display font-normal uppercase text-2xl sm:text-3xl">
      {children}
      <span className="mt-2 block h-px w-16 bg-gold" />
    </h2>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

function PeriodCard({ title, period }: { title: string; period: DashaPeriod | null }) {
  return (
    <div className="border border-border bg-card p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
      {period ? (
        <>
          <p className="mt-1 font-display font-normal uppercase text-2xl">{PLANET_NAMES[period.lord]}</p>
          <p className="mt-1 text-sm tabular-nums">
            {fmtDate(period.start)} – {fmtDate(period.end)}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm">Outside the 120-year cycle.</p>
      )}
    </div>
  );
}

export function ChartResults({ chart }: { chart: ChartResult }) {
  const { birth, ascendant, dasha } = chart;
  const demo = chart.engine.isDemonstration;
  const time = birth.time;
  const timeText = time
    ? `${time.hour % 12 === 0 ? 12 : time.hour % 12}:${String(time.minute).padStart(2, "0")} ${time.hour < 12 ? "AM" : "PM"}`
    : "Unknown";

  return (
    <div className="space-y-12">
      {demo ? (
        <div role="alert" className="border-2 border-destructive bg-card p-4 sm:p-5">
          <p className="font-semibold uppercase tracking-wider text-destructive">
            Demonstration data — not a real birth chart
          </p>
          <p className="mt-2 leading-relaxed">
            The astronomical calculation engine is not connected yet. The planetary positions,
            Ascendant and Dasha below are a fixed sample and do not depend on the birth details
            entered. Only the birth place, coordinates and time zone shown are real.
          </p>
        </div>
      ) : null}

      <section aria-labelledby="birth-details" className="space-y-5">
        <h2 id="birth-details" className="sr-only">
          Birth details
        </h2>
        <SectionTitle>{birth.name ? `Birth details for ${birth.name}` : "Birth details"}</SectionTitle>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Date of birth">
            {birth.date.day} {MONTHS[birth.date.month - 1]} {birth.date.year}
          </Fact>
          <Fact label="Time of birth">{timeText}</Fact>
          <Fact label="Birth place found">{birth.placeLabel}</Fact>
          <Fact label="Coordinates">
            {fmtCoord(birth.latitude, "N", "S")}, {fmtCoord(birth.longitude, "E", "W")}
          </Fact>
          <Fact label="Time zone at birth">
            {birth.timeZone} · {formatUtcOffset(birth.utcOffsetSeconds)}
            {birth.daylightTime ? " (daylight saving time)" : ""}
          </Fact>
          <Fact label="Universal Time">
            {birth.utc.slice(0, 16).replace("T", " ")} UT
          </Fact>
          {chart.settings.ayanamshaDegrees !== null ? (
            <Fact label="Lahiri ayanamsha">{formatDms(chart.settings.ayanamshaDegrees)}</Fact>
          ) : null}
        </dl>
        {!birth.timeKnown ? (
          <p className="border-l-2 border-gold bg-gold-soft px-3 py-2 leading-relaxed">
            Birth time unknown: the Ascendant and houses are left out, and positions are for
            midday on the birth date. The Moon, its nakshatra and the Dasha dates are approximate.
          </p>
        ) : null}
        {birth.timeStatus === "ambiguous" ? (
          <p className="border-l-2 border-gold bg-gold-soft px-3 py-2 leading-relaxed">
            Clocks were set back that day, so this clock time happened twice. The earlier one
            (daylight saving time) has been used.
          </p>
        ) : null}
        {birth.timeStatus === "nonexistent" ? (
          <p className="border-l-2 border-gold bg-gold-soft px-3 py-2 leading-relaxed">
            Clocks were set forward that day, so this clock time was skipped. Please check the
            birth time.
          </p>
        ) : null}
      </section>

      <section className="space-y-6">
        <SectionTitle>Rasi chart</SectionTitle>
        <SouthIndianChart chart={chart} />
        {ascendant ? (
          <p className="text-center text-lg">
            Ascendant (Lagna):{" "}
            <strong>
              {signAt(ascendant.sign).name} {formatDms(ascendant.degreeInSign)}
            </strong>{" "}
            · {nakshatraAt(ascendant.nakshatra)}, pada {ascendant.pada}
          </p>
        ) : null}
      </section>

      <section className="space-y-5">
        <SectionTitle>Planetary positions</SectionTitle>
        {demo ? null : (
          <p className="text-sm text-muted-foreground">
            Calculated with {chart.engine.name}: sidereal zodiac, Lahiri ayanamsha, true Rahu and
            Ketu, whole sign houses.
          </p>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Planet</TableHead>
              <TableHead>Sign</TableHead>
              <TableHead>Degree</TableHead>
              <TableHead>House</TableHead>
              <TableHead>Nakshatra</TableHead>
              <TableHead>Pada</TableHead>
              <TableHead>Motion</TableHead>
              <TableHead>Combust</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {chart.planets.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-semibold">{PLANET_NAMES[p.id]}</TableCell>
                <TableCell>
                  {signAt(p.sign).name}{" "}
                  <span className="text-muted-foreground">({signAt(p.sign).sanskrit})</span>
                </TableCell>
                <TableCell className="tabular-nums">{formatDms(p.degreeInSign)}</TableCell>
                <TableCell>{p.house ?? "—"}</TableCell>
                <TableCell>{nakshatraAt(p.nakshatra)}</TableCell>
                <TableCell>{p.pada}</TableCell>
                <TableCell>{p.retrograde ? "Retrograde" : "Direct"}</TableCell>
                <TableCell>{p.combust === null ? "—" : p.combust ? "Yes" : "No"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="space-y-6">
        <SectionTitle>Vimshottari Dasha</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <PeriodCard title="Current Mahadasha" period={dasha.currentMahadasha} />
          <PeriodCard title="Current Antardasha" period={dasha.currentAntardasha} />
          <div className="border border-border bg-card p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Balance at birth
            </p>
            <p className="mt-1 font-display font-normal uppercase text-2xl">
              {PLANET_NAMES[dasha.birthLord]}
            </p>
            <p className="mt-1 text-sm tabular-nums">
              {dasha.balance.years} years, {dasha.balance.months} months, {dasha.balance.days} days
              remaining
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-display font-normal uppercase text-xl">Mahadasha sequence</h3>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Mahadasha</TableHead>
                <TableHead>Begins</TableHead>
                <TableHead>Ends</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dasha.mahadashas.map((m, i) => {
                const current = m.start === dasha.currentMahadasha?.start;
                return (
                  <TableRow key={m.start} className={current ? "bg-gold-soft" : undefined}>
                    <TableCell className="font-semibold">
                      {PLANET_NAMES[m.lord]}
                      {current ? (
                        <span className="ml-2 text-xs font-normal uppercase tracking-wider text-gold-deep">
                          current
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {i === 0 ? `Birth (${fmtDate(birth.utc)})` : fmtDate(m.start)}
                    </TableCell>
                    <TableCell className="tabular-nums">{fmtDate(m.end)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
