import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { searchPlaces, type PlaceSearch } from "./geocode.server";

/**
 * Public: birth place suggestions for the form's dropdown.
 * POST so the typed text is never part of a URL; nothing is saved or logged.
 */
export const suggestPlaces = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ query: z.string().trim().min(2).max(120) }).parse(d))
  .handler(async ({ data }): Promise<PlaceSearch> => searchPlaces(data.query));
