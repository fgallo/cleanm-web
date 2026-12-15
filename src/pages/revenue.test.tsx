import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import type { Revenue } from "@/api/revenue.ts";
import {
  json,
  mockApi,
  networkFailure,
  routes,
  type ApiRequest,
} from "@/test/api.ts";
import { clients, revenue2026, revenueOf, session } from "@/test/fixtures.ts";
import { renderApp } from "@/test/render.tsx";

afterEach(() => {
  vi.useRealTimers();
});

// Noon in Toronto on November 17, 2026.
function inNovember() {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-17T17:00:00Z"),
  });
}

// The row of the table that starts with this: a month, or "Total".
function rowOf(text: string): HTMLElement {
  const row = screen.getByText(text).closest("tr");
  if (row === null) {
    throw new Error(`No row for ${text}`);
  }
  return row;
}

// The amounts of a row, in the order of the columns.
function amountsOf(text: string): (string | null)[] {
  return within(rowOf(text))
    .getAllByRole("cell")
    .slice(1)
    .map((cell) => cell.textContent);
}

// The address the last year was asked for at.
function lastYear(requests: ApiRequest[]): string | undefined {
  return requests.findLast((r) => r.path === "/revenue")?.url;
}

// 2026 as the fixtures have it, and nothing in any other year.
function revenueOfYear(request: ApiRequest): Revenue {
  const year = Number(new URL(request.url).searchParams.get("year"));
  return year === 2026 ? revenue2026 : revenueOf(year);
}

const in2026 = "http://api.test/revenue?year=2026";

test("shows this year month by month, from the menu", async () => {
  inNovember();
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": () => json(200, revenue2026),
      "GET /invoices": () => json(200, []),
    }),
  );
  renderApp({ route: "/" });

  const link = await screen.findByRole("link", { name: "Revenue" });
  fireEvent.click(link);

  expect(await screen.findByRole("heading", { name: "Revenue" })).toBeDefined();
  expect(link.getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();
  // Nowhere to return to while this year is the one shown.
  expect(screen.queryByRole("link", { name: "This year" })).toBeNull();

  await screen.findByText("November");
  expect(lastYear(requests)).toBe(in2026);
  expect(
    screen.getAllByRole("columnheader").map((column) => column.textContent),
  ).toEqual([
    "Month",
    "Invoiced",
    "Paid",
    "Outstanding",
    "Received",
    "Not invoiced",
  ]);
  // The twelve months in order, and what the year comes to below them.
  expect(
    screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.firstElementChild?.textContent),
  ).toEqual([
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
    "Total",
  ]);

  // Paid in full, though half of it only came in the month after.
  expect(amountsOf("October")).toEqual([
    "$180.00",
    "$180.00",
    "$0.00",
    "$90.00",
    "$0.00",
  ]);
  expect(amountsOf("November")).toEqual([
    "$363.30",
    "$113.00",
    "$250.30",
    "$203.00",
    "$0.00",
  ]);
  expect(amountsOf("December")).toEqual([
    "$0.00",
    "$0.00",
    "$0.00",
    "$0.00",
    "$135.00",
  ]);
  expect(amountsOf("Total")).toEqual([
    "$543.30",
    "$293.00",
    "$250.30",
    "$293.00",
    "$135.00",
  ]);

  // An amount of nothing steps back, so that the rest stands out.
  expect(
    within(rowOf("October"))
      .getAllByRole("cell")
      .slice(1)
      .map((cell) => cell.className.includes("text-muted-foreground")),
  ).toEqual([false, false, true, false, true]);

  // Work with no invoice yet leads to the calendar of its month, where it
  // is invoiced. Nothing else among the amounts leads anywhere.
  expect(
    within(rowOf("December"))
      .getByRole("link", { name: "$135.00" })
      .getAttribute("href"),
  ).toBe("/calendar?date=2026-12-01");
  expect(within(rowOf("November")).getAllByRole("link")).toHaveLength(1);
  expect(within(rowOf("Total")).queryByRole("link")).toBeNull();

  // A month leads to its invoices.
  const november = screen.getByRole("link", { name: "November" });
  expect(november.getAttribute("href")).toBe("/invoices?month=2026-11");
  fireEvent.click(november);
  expect(
    await screen.findByRole("heading", { name: "November 2026" }),
  ).toBeDefined();
});

test("moves from one year to the next, and back to this one", async () => {
  inNovember();
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": (request) => json(200, revenueOfYear(request)),
    }),
  );
  renderApp({ route: "/revenue" });
  await screen.findByText("November");

  fireEvent.click(screen.getByRole("link", { name: "Previous year" }));

  // A year of zeros is said in a sentence, not in twelve rows of them.
  expect(
    await screen.findByText(
      "Nothing was invoiced, received or left to invoice in 2025.",
    ),
  ).toBeDefined();
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.getByRole("heading", { name: "2025" })).toBeDefined();
  expect(lastYear(requests)).toBe("http://api.test/revenue?year=2025");
  expect(
    screen.getByRole("link", { name: "This year" }).getAttribute("href"),
  ).toBe("/revenue");

  // Forward, through this year and past it.
  fireEvent.click(screen.getByRole("link", { name: "Next year" }));
  await screen.findByText("November");
  expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();
  expect(screen.queryByRole("link", { name: "This year" })).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "Next year" }));

  expect(
    await screen.findByText(
      "Nothing was invoiced, received or left to invoice in 2027.",
    ),
  ).toBeDefined();
  expect(lastYear(requests)).toBe("http://api.test/revenue?year=2027");

  fireEvent.click(screen.getByRole("link", { name: "This year" }));

  await screen.findByText("November");
  expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();
  expect(lastYear(requests)).toBe(in2026);
});

test("shows the year in the address", async () => {
  inNovember();
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": () =>
        json(200, revenueOf(2024, { "2024-02": { receivedCents: 4500 } })),
    }),
  );
  renderApp({ route: "/revenue?year=2024" });

  await screen.findByText("February");
  expect(screen.getByRole("heading", { name: "2024" })).toBeDefined();
  expect(lastYear(requests)).toBe("http://api.test/revenue?year=2024");
  expect(screen.getByRole("link", { name: "This year" })).toBeDefined();
  // One amount in the whole year is enough for its table.
  expect(amountsOf("February")).toEqual([
    "$0.00",
    "$0.00",
    "$0.00",
    "$45.00",
    "$0.00",
  ]);
  expect(amountsOf("Total")).toEqual([
    "$0.00",
    "$0.00",
    "$0.00",
    "$45.00",
    "$0.00",
  ]);
  expect(
    screen.getByRole("link", { name: "February" }).getAttribute("href"),
  ).toBe("/invoices?month=2024-02");
});

test("takes this year where the business is", async () => {
  // 02:00 UTC on January 1 is still the evening of December 31 in Toronto.
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2027-01-01T02:00:00Z"),
  });
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": () => json(200, revenue2026),
    }),
  );
  renderApp({ route: "/revenue" });

  await screen.findByText("November");
  expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();
  expect(lastYear(requests)).toBe(in2026);
});

// The API answers for 2000 to 2100, and a year is four digits.
test.each(["1999", "2101", "26", "02025", "2026-11", "last"])(
  "shows this year when the address says %s",
  async (year) => {
    inNovember();
    const requests = mockApi(
      routes({
        "GET /auth/me": () => json(200, session),
        "GET /revenue": () => json(200, revenue2026),
      }),
    );
    renderApp({ route: `/revenue?year=${year}` });

    await screen.findByText("November");
    expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();
    expect(lastYear(requests)).toBe(in2026);
    expect(screen.queryByRole("link", { name: "This year" })).toBeNull();
  },
);

test.each([
  { year: 2000, missing: "Previous year", offered: "Next year", leads: 2001 },
  { year: 2100, missing: "Next year", offered: "Previous year", leads: 2099 },
])(
  "offers no year the API has no answer for, from $year",
  async ({ year, missing, offered, leads }) => {
    inNovember();
    const requests = mockApi(
      routes({
        "GET /auth/me": () => json(200, session),
        "GET /revenue": (request) => json(200, revenueOfYear(request)),
      }),
    );
    renderApp({ route: `/revenue?year=${String(year)}` });

    await screen.findByText(/^Nothing was invoiced/);
    expect(lastYear(requests)).toBe(
      `http://api.test/revenue?year=${String(year)}`,
    );
    expect(screen.queryByRole("link", { name: missing })).toBeNull();
    expect(
      screen.getByRole("link", { name: offered }).getAttribute("href"),
    ).toBe(`/revenue?year=${String(leads)}`);
  },
);

test("offers to try again when the revenue fails to load", async () => {
  inNovember();
  let attempts = 0;
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": () => {
        attempts += 1;
        return attempts === 1 ? networkFailure() : json(200, revenue2026);
      },
    }),
  );
  renderApp({ route: "/revenue" });

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  // The year stays in place while its months are missing.
  expect(screen.getByRole("heading", { name: "2026" })).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("November")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("asks for the year again each time it is opened", async () => {
  inNovember();
  // Bob paid the rest of his invoice between the two visits to the page.
  const afterPayment = revenueOf(2026, {
    "2026-11": {
      invoicedCents: 36330,
      paidCents: 22600,
      outstandingCents: 13730,
      receivedCents: 22600,
    },
  });
  let answers = 0;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /revenue": () => {
        answers += 1;
        return json(200, answers === 1 ? revenue2026 : afterPayment);
      },
      "GET /clients": () => json(200, clients),
    }),
  );
  // Nothing fetched is asked for again by itself, and nothing marks the
  // revenue stale: it is not kept once the page is left.
  renderApp({ route: "/revenue", keepFetched: true });

  await screen.findByText("November");
  expect(amountsOf("November")[2]).toBe("$250.30");

  fireEvent.click(screen.getByRole("link", { name: "Clients" }));
  await screen.findByRole("heading", { name: "Clients" });
  fireEvent.click(screen.getByRole("link", { name: "Revenue" }));

  await screen.findByText("November");
  expect(amountsOf("November")[2]).toBe("$137.30");
  expect(requests.filter((r) => r.path === "/revenue")).toHaveLength(2);
});
