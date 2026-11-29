const DAY_MS = 24 * 60 * 60 * 1000;

// Czech public holidays and the office shutdown between Christmas and New Year.
const DAYS_OFF = new Set([
  "01-01", "05-01", "05-08", "07-05", "07-06", "09-28", "10-28", "11-17",
  "12-24", "12-25", "12-26", "12-27", "12-28", "12-29", "12-30", "12-31",
]);

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

// A week is labelled by its Monday but runs from Tuesday to the next Monday.
export function workingDayShare(weekLabel: Date): number {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekLabel, i + 1));
  return days.filter(isWorkingDay).length / 5;
}

function isWorkingDay(day: Date): boolean {
  const isWeekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
  return !isWeekend && !isHoliday(day);
}

function isHoliday(day: Date): boolean {
  const easter = easterSunday(day.getUTCFullYear());
  const goodFridayAndEasterMonday = [addDays(easter, -2), addDays(easter, 1)].map(isoDate);
  return DAYS_OFF.has(isoDate(day).slice(5)) || goodFridayAndEasterMonday.includes(isoDate(day));
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

// Anonymous Gregorian algorithm (Meeus, Jones, Butcher).
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}
