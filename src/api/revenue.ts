import { queryOptions } from "@tanstack/react-query";

import { get } from "./client.ts";

// One month of GET /revenue, which counts on two bases side by side. By the
// month an invoice was issued in: what was invoiced, how much of that came
// in, whenever it did, and what is still to come. By the month a payment is
// dated in: what was received, whichever invoice it paid. And the work done
// in the month that has no invoice yet.
export type MonthRevenue = {
  // YYYY-MM.
  month: string;
  // The totals of the invoices issued in the month.
  invoicedCents: number;
  // What came in for those invoices, in this month or in a later one.
  paidCents: number;
  // The difference: what those invoices still have to receive.
  outstandingCents: number;
  // The completed jobs of the month with no invoice yet, at the job's price.
  uninvoicedCents: number;
  // The payments dated in the month.
  receivedCents: number;
};

// The shape GET /revenue returns: the twelve months of a year, in order,
// zeros where nothing happened.
export type Revenue = {
  year: number;
  months: MonthRevenue[];
};

// The years the API answers for; any other is a 400.
export const revenueYears = { first: 2000, last: 2100 } as const;

export const revenueKeys = {
  all: ["revenue"] as const,
  year: (year: number) => [...revenueKeys.all, year] as const,
};

// GET /revenue?year=. Every invoice, payment and completed job changes
// these amounts, so the answer is not kept once nothing shows it
// (`gcTime`): the page asks again each time it opens, and no page that
// changes one of those has to know this one exists.
export function revenueQueryOptions(year: number) {
  return queryOptions({
    queryKey: revenueKeys.year(year),
    queryFn: () => get<Revenue>(`/revenue?year=${String(year)}`),
    gcTime: 0,
  });
}
