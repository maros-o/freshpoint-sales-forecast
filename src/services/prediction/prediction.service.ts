import type { PredictBody, SalesWeek } from "../../schemas/prediction.schema.ts";
import { defaultParams } from "../../utils/env.ts";
import { forecast } from "./forecast.ts";

type Prediction = {
  data: SalesWeek[];
  params: { name: string; value: number }[];
  timestamp: string;
};

let lastPrediction: Prediction | undefined;

export function createPrediction({ data, params = [] }: PredictBody): Prediction {
  const modelParams = {
    ...defaultParams,
    ...Object.fromEntries(params.map(({ name, value }) => [name, value])),
  };
  const history = data.toSorted((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const { fitted, future } = forecast(history, modelParams);

  lastPrediction = {
    data: [...fitted, ...future],
    params: Object.entries(modelParams).map(([name, value]) => ({ name, value })),
    timestamp: new Date().toISOString(),
  };
  return lastPrediction;
}

export const getLastPrediction = () => lastPrediction;
