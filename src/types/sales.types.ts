import type { z } from "zod";
import type { salesWeekSchema } from "../schemas/prediction.schema.ts";

export type SalesWeek = z.infer<typeof salesWeekSchema>;
