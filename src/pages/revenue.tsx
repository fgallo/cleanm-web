import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { Temporal } from "temporal-polyfill";

import {
  revenueQueryOptions,
  revenueYears,
  type MonthRevenue,
} from "@/api/revenue.ts";
import { useSession } from "@/auth/session-context.ts";
import RequestFailed from "@/components/request-failed.tsx";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { parseYear } from "@/lib/dates.ts";
import { formatMoney, formatMonthName } from "@/lib/format.ts";

function yearPath(year: number): string {
  return `/revenue?year=${String(year)}`;
}

// The year an address names, when it is one the API answers for.
function yearAsked(value: string): number | null {
  const year = parseYear(value);
  return year !== null &&
    year >= revenueYears.first &&
    year <= revenueYears.last
    ? year
    : null;
}

// What a year came to, month by month: invoiced, paid and still to come in,
// what was received, and the work waiting for an invoice. The year is in
// the address (`?year=YYYY`), so the arrows are links and a year can be
// returned to; without one, or with anything that is not a year the API
// answers for, it is the year the business is in.
export default function RevenuePage() {
  const { organization } = useSession();
  const [searchParams] = useSearchParams();
  const thisYear = Temporal.Now.plainDateISO(organization.timezone).year;
  const year = yearAsked(searchParams.get("year") ?? "") ?? thisYear;
  const revenue = useQuery(revenueQueryOptions(year));

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="font-heading text-xl font-semibold">Revenue</h1>
        <div className="flex items-center gap-2">
          {year !== thisYear && (
            <Link
              to="/revenue"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              This year
            </Link>
          )}
          {year > revenueYears.first && (
            <Link
              to={yearPath(year - 1)}
              aria-label="Previous year"
              className={cn(
                buttonVariants({ variant: "outline", size: "icon-sm" }),
              )}
            >
              <ChevronLeft />
            </Link>
          )}
          <h2 className="min-w-16 text-center font-medium">{year}</h2>
          {year < revenueYears.last && (
            <Link
              to={yearPath(year + 1)}
              aria-label="Next year"
              className={cn(
                buttonVariants({ variant: "outline", size: "icon-sm" }),
              )}
            >
              <ChevronRight />
            </Link>
          )}
        </div>
      </div>
      {revenue.isPending && <p className="text-muted-foreground">Loading…</p>}
      {revenue.isError && (
        <RequestFailed
          error={revenue.error}
          onRetry={() => void revenue.refetch()}
        />
      )}
      {revenue.isSuccess &&
        (revenue.data.months.every(nothingHappened) ? (
          <p className="text-muted-foreground">
            Nothing was invoiced, received or left to invoice in {year}.
          </p>
        ) : (
          <RevenueTable months={revenue.data.months} />
        ))}
    </>
  );
}

// The amounts of a month, in the order of their columns. The first three
// count the invoices issued in the month, whenever they were paid; the
// fourth the payments dated in it, whichever invoice they paid.
const columns: {
  name: string;
  cents: (month: MonthRevenue) => number;
  // Where an amount of the column leads, when it leads anywhere.
  to?: (month: MonthRevenue) => string;
}[] = [
  { name: "Invoiced", cents: (month) => month.invoicedCents },
  { name: "Paid", cents: (month) => month.paidCents },
  { name: "Outstanding", cents: (month) => month.outstandingCents },
  { name: "Received", cents: (month) => month.receivedCents },
  {
    name: "Not invoiced",
    cents: (month) => month.uninvoicedCents,
    // The calendar of the month: a job is invoiced on the page of its day.
    to: (month) => `/calendar?date=${month.month}-01`,
  },
];

function nothingHappened(month: MonthRevenue): boolean {
  return columns.every((column) => column.cents(month) === 0);
}

// One row per month, in the order the API gives them, and what the year
// comes to below. A month leads to its invoices.
function RevenueTable({ months }: { months: MonthRevenue[] }) {
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Month</TableHead>
            {columns.map((column) => (
              <TableHead key={column.name} className="text-right">
                {column.name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {months.map((month) => (
            <TableRow key={month.month}>
              <TableCell className="font-medium">
                <Link
                  to={`/invoices?month=${month.month}`}
                  className="hover:underline"
                >
                  {formatMonthName(Temporal.PlainYearMonth.from(month.month))}
                </Link>
              </TableCell>
              {columns.map((column) => (
                <Amount
                  key={column.name}
                  cents={column.cents(month)}
                  to={column.to?.(month)}
                />
              ))}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            {columns.map((column) => (
              <Amount
                key={column.name}
                cents={months.reduce(
                  (sum, month) => sum + column.cents(month),
                  0,
                )}
              />
            ))}
          </TableRow>
        </TableFooter>
      </Table>
      {/* Paid and received are not the same money: one follows the invoice,
          the other the day the payment came in. */}
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Invoiced, paid and outstanding count the invoices issued in each month,
        whenever they were paid. Received counts the payments dated in the
        month, whichever invoice they paid. Not invoiced is the completed jobs
        of the month that have no invoice yet.
      </p>
    </>
  );
}

// An amount in its column, muted when it is nothing, so that the months
// where something happened stand out. With `to`, an amount that is
// something leads there.
function Amount({ cents, to }: { cents: number; to?: string }) {
  return (
    <TableCell
      className={cn(
        "text-right tabular-nums",
        cents === 0 && "text-muted-foreground",
      )}
    >
      {to !== undefined && cents !== 0 ? (
        <Link to={to} className="hover:underline">
          {formatMoney(cents)}
        </Link>
      ) : (
        formatMoney(cents)
      )}
    </TableCell>
  );
}
