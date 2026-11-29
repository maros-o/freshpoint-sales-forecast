import { z } from "zod";

export const salesWeekSchema = z.object({
  timestamp: z.iso.datetime({ error: "Must be a UTC date-time, e.g. 2021-06-21T00:00:00.000Z" }),
  value: z.number().nonnegative(),
});

export const modelParamsSchema = z.object({
  horizon: z.number().int().min(1).max(52),
  recentWeeks: z.number().int().min(0).max(12),
  decay: z.number().min(0).max(1),
});

const { horizon, recentWeeks, decay } = modelParamsSchema.shape;

const namedParamSchema = z.discriminatedUnion("name", [
  z.object({ name: z.literal("horizon"), value: horizon }),
  z.object({ name: z.literal("recentWeeks"), value: recentWeeks }),
  z.object({ name: z.literal("decay"), value: decay }),
]);

export const predictBodySchema = z.object({
  data: z
    .array(salesWeekSchema)
    .min(2)
    .max(1040)
    .refine(
      (weeks) => new Set(weeks.map(({ timestamp }) => Date.parse(timestamp))).size === weeks.length,
      "Each week can be in the data only once.",
    ),
  params: z
    .array(namedParamSchema)
    .refine(
      (params) => new Set(params.map(({ name }) => name)).size === params.length,
      "Each param can be given only once.",
    )
    .optional(),
});

export type SalesWeek = z.infer<typeof salesWeekSchema>;
export type ModelParams = z.infer<typeof modelParamsSchema>;
export type PredictBody = z.infer<typeof predictBodySchema>;
