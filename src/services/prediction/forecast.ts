import type { ModelParams, SalesWeek } from "../../schemas/prediction.schema.ts";
import { HttpError } from "../../utils/errors.ts";
import { average, fitLine } from "../../utils/math.ts";
import { addDays, workingDayShare } from "./calendar.ts";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_WORKING_DAY_SHARE = 0.6; // Christmas weeks are too distorted to learn from.

export function forecast(history: SalesWeek[], { horizon, recentWeeks, decay }: ModelParams) {
  const weeks = history
    .map(({ timestamp, value }) => ({ date: new Date(timestamp), value }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ date, value }) => ({ date, value, share: workingDayShare(date) }));
  const weekIndex = (date: Date) => (date.getTime() - weeks[0].date.getTime()) / WEEK_MS;

  const salesPerFullWeek = weeks
    .filter(({ share }) => share >= MIN_WORKING_DAY_SHARE)
    .map(({ date, value, share }) => ({ x: weekIndex(date), y: value / share }));

  if (salesPerFullWeek.length < 2) {
    throw new HttpError(400, "The history needs at least 2 weeks with 3 or more working days.");
  }

  const trend = fitLine(salesPerFullWeek);
  const recentWeeksData = salesPerFullWeek.slice(salesPerFullWeek.length - recentWeeks);
  const recentGap = average(recentWeeksData.map(({ x, y }) => y - trend(x)));

  const estimate = (date: Date, share: number, gap = 0): SalesWeek => ({
    timestamp: date.toISOString(),
    value: Math.max(0, Math.round((trend(weekIndex(date)) + gap) * share)),
  });

  const lastWeek = weeks[weeks.length - 1].date;
  const lastLearnedWeek = salesPerFullWeek[salesPerFullWeek.length - 1].x;

  return {
    fitted: weeks.map(({ date, share }) => estimate(date, share)),
    future: Array.from({ length: horizon }, (_, i) => {
      const date = addDays(lastWeek, 7 * (i + 1));
      return estimate(date, workingDayShare(date), recentGap * decay ** (weekIndex(date) - lastLearnedWeek));
    }),
  };
}
