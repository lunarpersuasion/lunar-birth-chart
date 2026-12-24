import { describe, expect, it } from "vitest";

import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";
import { getRouter } from "@/router";

describe("Calculator sitemap", () => {
  it("includes only the public calculator, not the sitemap endpoint or embed variant", () => {
    expect(sitemapStaticPaths(getRouter())).toEqual(["/"]);
  });

  it("uses the public address without inventing a last-modified date", () => {
    const xml = sitemapXML("https://vedic-chart-calculator.lunarpersuasion.com", [{ path: "/" }]);
    expect(xml).toContain("<loc>https://vedic-chart-calculator.lunarpersuasion.com/</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
});