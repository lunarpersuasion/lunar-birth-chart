import { createServerFn } from "@tanstack/react-start";

import { birthInputSchema } from "./astro/birth-input";
import { computeChart } from "./astro/chart.server";
import type { ChartResult } from "./astro/types";
import { resolvePlaceById } from "./geocode.server";

export type CalculateChartResponse =
  | { ok: true; chart: ChartResult }
  | { ok: false; field: "place" | "form"; message: string };

/**
 * Public: looks up the selected birth place by its identifier, then computes the chart on the server.
 * Birth details are used for this response only; nothing is saved or logged.
 */
export const calculateChart = createServerFn({ method: "POST" })
  .inputValidator((d) => birthInputSchema.parse(d))
  .handler(async ({ data }): Promise<CalculateChartResponse> => {
    const lookup = await resolvePlaceById(data.placeId);
    if (!lookup.ok) return lookup;

    const chart = await computeChart(
      {
        name: data.name === "" ? null : data.name,
        date: { year: data.year, month: data.month, day: data.day },
        time: data.time,
        latitude: lookup.place.latitude,
        longitude: lookup.place.longitude,
        timeZone: lookup.place.timeZone,
        placeLabel: lookup.place.label,
      },
      Date.now(),
    );
    return { ok: true, chart };
  });
