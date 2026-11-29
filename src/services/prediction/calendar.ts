import Holidays from "date-holidays";

const DAY_MS = 24 * 60 * 60 * 1000;
const czechHolidays = new Holidays("CZ");
const publicHolidaysByYear = new Map<number, Set<string>>();

// Offices are mostly closed between Christmas and New Year.
const YEAR_END_SHUTDOWN = new Set(["12-27", "12-28", "12-29", "12-30", "12-31"]);

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

// A week is labelled by its Monday but runs from Tuesday to the next Monday.
export function workingDayShare(weekLabel: Date): number {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekLabel, i + 1));
  return days.filter(isWorkingDay).length / 5;
}

function isWorkingDay(day: Date): boolean {
  const date = day.toISOString().slice(0, 10);
  const weekday = day.getUTCDay();
  const isWeekend = weekday === 0 || weekday === 6;
  return !isWeekend && !publicHolidays(day.getUTCFullYear()).has(date) && !YEAR_END_SHUTDOWN.has(date.slice(5));
}

// date-holidays is slow per call, so each year is computed once.
function publicHolidays(year: number): Set<string> {
  let holidays = publicHolidaysByYear.get(year);
  if (!holidays) {
    const publicOnes = czechHolidays.getHolidays(year).filter(({ type }) => type === "public");
    holidays = new Set(publicOnes.map(({ date }) => date.slice(0, 10)));
    publicHolidaysByYear.set(year, holidays);
  }
  return holidays;
}
