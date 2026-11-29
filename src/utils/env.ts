import { z } from "zod";
import { modelParamsSchema } from "../schemas/prediction.schema.ts";
import type { ModelParams } from "../types/prediction.types.ts";

const { horizon, recentWeeks, decay } = modelParamsSchema.shape;

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default("0.0.0.0"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

  FORECAST_HORIZON: z.coerce.number().pipe(horizon).default(10),
  FORECAST_RECENT_WEEKS: z.coerce.number().pipe(recentWeeks).default(4),
  FORECAST_DECAY: z.coerce.number().pipe(decay).default(0.9),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(".env validation failed:");
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

export const defaultParams: ModelParams = {
  horizon: env.FORECAST_HORIZON,
  recentWeeks: env.FORECAST_RECENT_WEEKS,
  decay: env.FORECAST_DECAY,
};
