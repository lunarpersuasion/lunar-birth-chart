import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const SETTINGS: ReadonlyArray<readonly [string, string]> = [
  [
    "Sidereal Zodiac",
    "Uses the fixed-star zodiac rather than the tropical zodiac commonly used in Western astrology.",
  ],
  [
    "Lahiri Ayanamsha",
    "Uses the Lahiri system to calculate the difference between the tropical and sidereal zodiac positions.",
  ],
  [
    "True Rahu and Ketu",
    "Uses the calculated true positions of the lunar nodes rather than their mean positions.",
  ],
  [
    "Whole Sign Houses",
    "Each zodiac sign represents one complete house, beginning with the sign of your Ascendant.",
  ],
  [
    "South Indian Chart Style",
    "Displays your planetary placements in the traditional South Indian square chart format.",
  ],
  [
    "Vimshottari Dasha",
    "Provides the planetary period sequence based on your Moon's nakshatra at birth, including the current Mahadasha and Antardasha periods.",
  ],
];

/** Collapsed by default; explains the fixed settings. Presentation only. */
export function AboutCalculator() {
  return (
    <Accordion type="single" collapsible className="border-y border-border">
      <AccordionItem value="about" className="border-b-0">
        <AccordionTrigger className="py-3 font-display text-sm font-normal uppercase tracking-wider hover:text-gold-deep hover:no-underline">
          About This Calculator
        </AccordionTrigger>
        <AccordionContent className="space-y-4 pb-6 pt-1 text-left text-base leading-relaxed text-muted-foreground">
          <p>
            This calculator uses the sidereal zodiac and traditional Vedic astrology principles to
            generate your birth chart.
          </p>
          <ul className="space-y-3">
            {SETTINGS.map(([term, text]) => (
              <li key={term}>
                <span className="font-semibold text-foreground">{term}:</span> {text}
              </li>
            ))}
          </ul>
          <p>
            <span className="font-semibold text-foreground">Calculation Accuracy:</span> Planetary
            positions are calculated using Swiss Ephemeris.
          </p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
