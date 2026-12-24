const LINKS = [
  {
    label: "Explore the Vedic Chart Essentials Guide",
    href: "https://www.lunarpersuasion.com/service-page/vedic-chart-essentials",
  },
  {
    label: "Book a Personal Natal Chart Analysis",
    href: "https://www.lunarpersuasion.com/service-page/natal-chart-analysis",
  },
] as const;

/** Shown only beneath a successfully generated chart. */
export function NextSteps() {
  return (
    <section aria-labelledby="next-steps" className="border-t border-border pt-10">
      <h2 id="next-steps" className="font-display text-2xl font-normal uppercase sm:text-3xl">
        Continue Exploring Your Vedic Chart
        <span className="mt-2 block h-px w-16 bg-gold" />
      </h2>
      <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
        Your birth chart is just the beginning. Explore these resources to deepen your
        understanding of Vedic astrology and your own chart.
      </p>
      <ul className="mt-5 space-y-3">
        {LINKS.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold-deep underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
