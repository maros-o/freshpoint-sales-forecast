import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { predictBodySchema } from "../schemas/prediction.schema.ts";
import { createPrediction, getLastPrediction } from "../services/prediction/prediction.service.ts";
import { HttpError } from "../utils/errors.ts";

export const predictionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post("/predict", { schema: { body: predictBodySchema } }, async (request) => {
    const { data } = createPrediction(request.body);
    return { data };
  });

  app.get("/prediction", async () => {
    const prediction = getLastPrediction();
    if (!prediction) throw new HttpError(404, "No prediction yet. Call POST /predict first.");
    return prediction;
  });
};
