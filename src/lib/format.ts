import type { Temporal } from "temporal-polyfill";

// One business, in Canada: the organization has no currency or locale yet.
// The API's invoice PDF makes the same assumption.
const locale = "en-CA";
const currency = "CAD";

const money = new Intl.NumberFormat(locale, { style: "currency", currency });
const quantity = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
const list = new Intl.ListFormat(locale, { type: "conjunction" });

// Integer cents as "$135.00".
export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

// Several things in a sentence: "cash", "cash and e-transfer".
export function formatList(items: string[]): string {
  return list.format(items);
}

// A duration in minutes as hours, "3 h" or "2.5 h": the business charges
// by the hour.
export function formatHours(minutes: number): string {
  return `${quantity.format(minutes / 60)} h`;
}

// A stretch of time in minutes as it is spent, "1 h 15 min", "3 h" or
// "45 min": the time at a house is counted to the minute.
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// Basis points as a percentage, "13%" or "12.5%": 100 of them are 1%.
export function formatPercent(basisPoints: number): string {
  return `${quantity.format(basisPoints / 100)}%`;
}

// "Tuesday, November 17, 2026".
export function formatDay(day: Temporal.PlainDate): string {
  return day.toLocaleString(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// "Nov 17, 2026": a day where a list has no room for the weekday.
export function formatDate(day: Temporal.PlainDate): string {
  return day.toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// "November 2026". Through its first day: `toLocaleString` refuses a year
// and month of the ISO calendar, which is what a YYYY-MM is.
export function formatMonth(month: Temporal.PlainYearMonth): string {
  return month
    .toPlainDate({ day: 1 })
    .toLocaleString(locale, { year: "numeric", month: "long" });
}

// "November": a month where the year is already said, as in a list of the
// months of one.
export function formatMonthName(month: Temporal.PlainYearMonth): string {
  return month
    .toPlainDate({ day: 1 })
    .toLocaleString(locale, { month: "long" });
}

// "Tuesday".
export function formatWeekday(day: Temporal.PlainDate): string {
  return day.toLocaleString(locale, { weekday: "long" });
}

// "9:00 a.m.".
export function formatTime(time: Temporal.PlainTime): string {
  return time.toLocaleString(locale, { hour: "numeric", minute: "2-digit" });
}
