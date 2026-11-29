import type { Forecast, ModelParams } from "../../types/prediction.types.ts";
import type { SalesWeek } from "../../types/sales.types.ts";
import { HttpError } from "../../utils/errors.ts";
import { average, fitLine, type Point } from "../../utils/math.ts";
import { addDays, workingDayShare } from "./calendar.ts";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_WORKING_DAY_SHARE = 0.6; // Christmas weeks are too distorted to learn from.

export function forecast(history: SalesWeek[], { horizon, recentWeeks, decay }: ModelParams): Forecast {
  const start = Date.parse(history[0].timestamp);
  const weekIndex = (date: Date) => (date.getTime() - start) / WEEK_MS;

  const salesPerFullWeek: Point[] = history
    .map(({ timestamp, value }) => ({ date: new Date(timestamp), value, share: workingDayShare(new Date(timestamp)) }))
    .filter(({ share }) => share >= MIN_WORKING_DAY_SHARE)
    .map(({ date, value, share }) => ({ x: weekIndex(date), y: value / share }));

  if (salesPerFullWeek.length < 2) {
    throw new HttpError(400, "The history needs at least 2 weeks with 3 or more working days.");
  }

  const trend = fitLine(salesPerFullWeek);
  const recentWeeksData = salesPerFullWeek.slice(salesPerFullWeek.length - recentWeeks);
  const recentGap = average(recentWeeksData.map(({ x, y }) => y - trend(x)));

  const estimate = (date: Date, gap = 0) =>
    salesWeek(date, (trend(weekIndex(date)) + gap) * workingDayShare(date));

  const lastWeek = new Date(history[history.length - 1].timestamp);
  const lastLearnedWeek = salesPerFullWeek[salesPerFullWeek.length - 1].x;

  return {
    fitted: history.map(({ timestamp }) => estimate(new Date(timestamp))),
    future: Array.from({ length: horizon }, (_, i) => {
      const date = addDays(lastWeek, 7 * (i + 1));
      return estimate(date, recentGap * decay ** (weekIndex(date) - lastLearnedWeek));
    }),
  };
}

const salesWeek = (date: Date, value: number): SalesWeek => ({
  timestamp: date.toISOString(),
  value: Math.max(0, Math.round(value)),
});
