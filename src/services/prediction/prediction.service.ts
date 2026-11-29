import type { ModelParams, PredictBody, Prediction } from "../../types/prediction.types.ts";
import { defaultParams } from "../../utils/env.ts";
import { forecast } from "./forecast.ts";

let lastPrediction: Prediction | undefined;

export function createPrediction({ data, params = [] }: PredictBody): Prediction {
  const modelParams: ModelParams = {
    ...defaultParams,
    ...Object.fromEntries(params.map(({ name, value }) => [name, value])),
  };
  const history = data.toSorted((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const { fitted, future } = forecast(history, modelParams);

  lastPrediction = {
    data: [...fitted, ...future],
    params: (Object.keys(modelParams) as (keyof ModelParams)[]).map((name) => ({ name, value: modelParams[name] })),
    timestamp: new Date().toISOString(),
  };
  return lastPrediction;
}

export const getLastPrediction = () => lastPrediction;
