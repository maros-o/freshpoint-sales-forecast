import type { z } from "zod";
import type { modelParamsSchema, predictBodySchema } from "../schemas/prediction.schema.ts";
import type { SalesWeek } from "./sales.types.ts";

export type ModelParams = z.infer<typeof modelParamsSchema>;

export type PredictBody = z.infer<typeof predictBodySchema>;

export type Forecast = {
  fitted: SalesWeek[];
  future: SalesWeek[];
};

export type Prediction = {
  data: SalesWeek[];
  params: { name: keyof ModelParams; value: number }[];
  timestamp: string;
};
