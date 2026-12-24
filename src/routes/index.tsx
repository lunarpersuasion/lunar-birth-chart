import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";

import { AboutCalculator } from "@/components/AboutCalculator";
import { BirthForm, type FormErrors } from "@/components/BirthForm";
import { ChartResults } from "@/components/ChartResults";
import { NextSteps } from "@/components/NextSteps";
import type { BirthInput } from "@/lib/astro/birth-input";
import { calculateChart } from "@/lib/chart.functions";
import { SOURCE_CODE_URL } from "@/lib/site";

const TITLE = "Vedic Birth Chart Calculator — Lunar Persuasion";
const DESCRIPTION =
  "Generate a sidereal Vedic birth chart in the South Indian style: Lahiri ayanamsha, true Rahu and Ketu, whole sign houses, nakshatras and Vimshottari Dasha.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  // ?embed=1 hides the page header for use inside an iframe; the licence notice stays.
  validateSearch: (search: Record<string, unknown>): { embed?: boolean } => {
    const value = search["embed"];
    return value === 1 || value === "1" || value === true ? { embed: true } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { embed } = Route.useSearch();
  const calculate = useServerFn(calculateChart);
  const resultsRef = useRef<HTMLDivElement>(null);

  const mutation = useMutation({
    mutationFn: (input: BirthInput) => calculate({ data: input }),
  });
  const result = mutation.data;
  const chart = result?.ok ? result.chart : null;

  useEffect(() => {
    if (chart) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [chart]);

  // Inside an iframe, tell the host page how tall the content is so it can resize the frame.
  useEffect(() => {
    if (window.parent === window) return;
    const post = () =>
      window.parent.postMessage(
        { type: "lunar-persuasion:height", height: document.documentElement.scrollHeight },
        "*",
      );
    const observer = new ResizeObserver(post);
    observer.observe(document.body);
    post();
    return () => observer.disconnect();
  }, []);

  let serverErrors: FormErrors = {};
  if (mutation.isError) {
    serverErrors = { form: "Something went wrong while preparing the chart. Please try again." };
  } else if (result && !result.ok) {
    serverErrors = { [result.field]: result.message };
  }

  return (
    <div className="min-h-screen bg-background">
      {embed ? null : (
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-5xl items-baseline justify-between gap-4 px-5 py-5">
            <p className="font-display font-normal uppercase text-2xl tracking-wide">
              <a href="https://www.lunarpersuasion.com" target="_blank" rel="noopener noreferrer">
                Lunar Persuasion
              </a>
            </p>
            <p className="hidden text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground sm:block">
              Sidereal Vedic Astrology
            </p>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold-deep"></p>
          <h1 className="mt-3 font-display font-normal uppercase text-4xl leading-tight sm:text-5xl">
            Vedic Birth Chart Calculator
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Generate your Vedic birth chart and explore your planetary placements, nakshatras, and Vimshottari Dasha periods using the sidereal zodiac.
          </p>
          <p className="mt-4 text-sm tracking-wide text-muted-foreground">
            Sidereal Zodiac · Lahiri Ayanamsha · True Rahu &amp; Ketu · Whole Sign Houses
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <AboutCalculator />
        </div>

        <div className="mx-auto mt-8 max-w-2xl border border-border bg-card p-5 sm:p-8">
          <BirthForm
            pending={mutation.isPending}
            serverErrors={serverErrors}
            onSubmit={(input) => mutation.mutate(input)}
          />
        </div>

        <div ref={resultsRef} className="scroll-mt-6">
          {chart ? (
            <div className="mt-14">
              <ChartResults chart={chart} />
              <div className="mt-14">
                <NextSteps />
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl space-y-1 px-5 py-6 text-sm text-muted-foreground">
          <p>
            {embed ? "" : "www.lunarpersuasion.com · Copyright 2027 Lunar Persuasion Publishing LLC · "}Planetary positions by Swiss Ephemeris. This
            calculator is free software under the GNU Affero General Public License, version 3 or
            later
            {SOURCE_CODE_URL ? (
              <>
                {" ·· "}
                <a
                  href={SOURCE_CODE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Source code
                </a>
              </>
            ) : null}
            .
          </p>
          <p>Place names from GeoNames (CC BY 4.0) via Open-Meteo.</p>
        </div>
      </footer>
    </div>
  );
}
