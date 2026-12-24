import { z } from "zod";

/** What the birth form sends. Shared by the form (messages) and the server (validation). */
export const birthInputSchema = z
  .object({
    name: z.string().trim().max(100, "Name must be under 100 characters."),
    year: z.number().int().min(1800, "Enter a year from 1800 onward.").max(2100),
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
    /** 24-hour local time, or null when the visitor does not know it. */
    time: z
      .object({
        hour: z.number().int().min(0).max(23),
        minute: z.number().int().min(0).max(59),
      })
      .nullable(),
    /** Identifier of the place the visitor picked from the lookup's suggestions. */
    placeId: z
      .number({ message: "Search for the birth location and select it from the list." })
      .int()
      .positive(),
  })
  .superRefine((v, ctx) => {
    const d = new Date(Date.UTC(v.year, v.month - 1, v.day));
    if (d.getUTCMonth() !== v.month - 1 || d.getUTCDate() !== v.day) {
      ctx.addIssue({ code: "custom", path: ["day"], message: "That date does not exist." });
    } else if (d.getTime() > Date.now() + 86_400_000) {
      ctx.addIssue({ code: "custom", path: ["day"], message: "The birth date is in the future." });
    }
  });

export type BirthInput = z.infer<typeof birthInputSchema>;
