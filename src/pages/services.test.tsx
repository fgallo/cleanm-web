import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import type { Job } from "@/api/jobs.ts";
import type { Service } from "@/api/services.ts";
import {
  apiError,
  json,
  mockApi,
  networkFailure,
  routes,
  validationError,
  type ApiRequest,
} from "@/test/api.ts";
import {
  aliceVisit,
  bobVisit,
  deepCleaning,
  moveInCleaning,
  moveOutCleaning,
  regularCleaning,
  series,
  serviceOf,
  services,
  session,
} from "@/test/fixtures.ts";
import { renderApp } from "@/test/render.tsx";

afterEach(() => {
  vi.useRealTimers();
});

// Not on the list yet.
const windowCleaning: Service = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d84",
  name: "Window cleaning",
  active: true,
  createdAt: "2026-12-05T15:00:00.000Z",
  updatedAt: "2026-12-05T15:00:00.000Z",
};

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function valueOf(label: string): string {
  return screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(label)
    .value;
}

// The services as the table lists them, from the top.
function listed(): (string | null | undefined)[] {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent);
}

// The row of the table that holds this name.
function rowOf(name: string): HTMLElement {
  const row = screen.getByText(name).closest("tr");
  if (row === null) {
    throw new Error(`No row for ${name}`);
  }
  return row;
}

function button(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>("button", { name });
}

function requestsOf(
  requests: ApiRequest[],
  method: string,
  path: string,
): ApiRequest[] {
  return requests.filter((r) => r.method === method && r.path === path);
}

test("lists the services from the menu in their order, those no longer offered included", async () => {
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () => json(200, services),
    }),
  );
  renderApp({ route: "/" });

  const link = await screen.findByRole("link", { name: "Services" });
  fireEvent.click(link);

  expect(
    await screen.findByRole("heading", { name: "Services" }),
  ).toBeDefined();
  expect(link.getAttribute("aria-current")).toBe("page");
  await screen.findByText("Regular cleaning");
  expect(listed()).toEqual([
    "Regular cleaning",
    "Deep cleaning",
    "Move-in cleaning",
    "Move-out cleaning",
  ]);
  expect(within(rowOf("Regular cleaning")).getByText("Active")).toBeDefined();
  expect(within(rowOf("Move-in cleaning")).getByText("Inactive")).toBeDefined();
});

test("says when there are no services yet", async () => {
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () => json(200, []),
    }),
  );
  renderApp({ route: "/services" });

  expect(await screen.findByText("No services yet.")).toBeDefined();
  expect(screen.getByRole("link", { name: "New service" })).toBeDefined();
});

test("offers to try again when the services fail to load", async () => {
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () => networkFailure(),
    }),
  );
  renderApp({ route: "/services" });

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
});

test("moves a service up and sends the whole order", async () => {
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () => json(200, services),
      "PUT /services/order": () =>
        json(200, [
          deepCleaning,
          regularCleaning,
          moveInCleaning,
          moveOutCleaning,
        ]),
    }),
  );
  renderApp({ route: "/services" });

  fireEvent.click(
    await screen.findByRole("button", { name: "Move Deep cleaning up" }),
  );

  await waitFor(() => {
    expect(listed()).toEqual([
      "Deep cleaning",
      "Regular cleaning",
      "Move-in cleaning",
      "Move-out cleaning",
    ]);
  });
  // Every service, the one no longer offered as well: the API takes no
  // less.
  expect(requestsOf(requests, "PUT", "/services/order")[0]?.body).toEqual({
    serviceIds: [
      deepCleaning.id,
      regularCleaning.id,
      moveInCleaning.id,
      moveOutCleaning.id,
    ],
  });
  // The answer is the list: it is not asked for again.
  expect(requestsOf(requests, "GET", "/services")).toHaveLength(1);
});

test("moves a service down, and neither the first up nor the last down", async () => {
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () => json(200, services),
      "PUT /services/order": () =>
        json(200, [
          regularCleaning,
          deepCleaning,
          moveOutCleaning,
          moveInCleaning,
        ]),
    }),
  );
  renderApp({ route: "/services" });

  await screen.findByText("Regular cleaning");
  expect(button("Move Regular cleaning up").disabled).toBe(true);
  expect(button("Move Regular cleaning down").disabled).toBe(false);
  expect(button("Move Move-out cleaning up").disabled).toBe(false);
  expect(button("Move Move-out cleaning down").disabled).toBe(true);
  fireEvent.click(button("Move Move-in cleaning down"));

  await waitFor(() => {
    expect(listed()).toEqual([
      "Regular cleaning",
      "Deep cleaning",
      "Move-out cleaning",
      "Move-in cleaning",
    ]);
  });
  expect(requestsOf(requests, "PUT", "/services/order")[0]?.body).toEqual({
    serviceIds: [
      regularCleaning.id,
      deepCleaning.id,
      moveOutCleaning.id,
      moveInCleaning.id,
    ],
  });
  // The ends are where the answer put them.
  expect(button("Move Move-in cleaning down").disabled).toBe(true);
  expect(button("Move Move-out cleaning down").disabled).toBe(false);
});

test("says why an order was refused and asks for the list again", async () => {
  // A service was added in another window since the list was read.
  let refused = false;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () =>
        json(200, refused ? [...services, windowCleaning] : services),
      "PUT /services/order": () => {
        refused = true;
        return validationError([
          {
            path: "serviceIds",
            message: "Must list every service of the organization",
          },
        ]);
      },
    }),
  );
  renderApp({ route: "/services" });

  fireEvent.click(
    await screen.findByRole("button", { name: "Move Deep cleaning up" }),
  );

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Must list every service of the organization",
  );
  // Nothing moved, and the list is the API's again, for the next attempt.
  expect(await screen.findByText("Window cleaning")).toBeDefined();
  expect(listed()).toEqual([
    "Regular cleaning",
    "Deep cleaning",
    "Move-in cleaning",
    "Move-out cleaning",
    "Window cleaning",
  ]);
  expect(requestsOf(requests, "GET", "/services")).toHaveLength(2);
});

test("adds a service, which goes to the end of the list", async () => {
  let created = false;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () =>
        json(200, created ? [...services, windowCleaning] : services),
      "POST /services": () => {
        created = true;
        return json(201, windowCleaning);
      },
    }),
  );
  // Nothing fetched is asked for again by itself: the list is, because it
  // has one more.
  renderApp({ route: "/services", keepFetched: true });

  fireEvent.click(await screen.findByRole("link", { name: "New service" }));
  expect(
    await screen.findByRole("heading", { name: "New service" }),
  ).toBeDefined();
  // A new service is active: there is no status to choose yet.
  expect(screen.queryByLabelText("Status")).toBeNull();
  fill("Name", "Window cleaning");
  fireEvent.click(screen.getByRole("button", { name: "Add service" }));

  expect(await screen.findByText("Window cleaning")).toBeDefined();
  expect(screen.getByRole("heading", { name: "Services" })).toBeDefined();
  expect(listed().at(-1)).toBe("Window cleaning");
  // Its name alone: neither a status nor a place is sent.
  expect(requests.find((r) => r.method === "POST")?.body).toEqual({
    name: "Window cleaning",
  });
});

test("renames a service and stops offering it", async () => {
  const retired: Service = {
    ...deepCleaning,
    name: "Spring cleaning",
    active: false,
  };
  let saved = false;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /services": () =>
        json(
          200,
          saved
            ? [regularCleaning, retired, moveInCleaning, moveOutCleaning]
            : services,
        ),
      [`GET /services/${deepCleaning.id}`]: () => json(200, deepCleaning),
      [`PATCH /services/${deepCleaning.id}`]: () => {
        saved = true;
        return json(200, retired);
      },
    }),
  );
  renderApp({ route: "/services" });

  fireEvent.click(
    await screen.findByRole("link", { name: "Edit Deep cleaning" }),
  );
  await screen.findByLabelText("Name");
  expect(valueOf("Name")).toBe("Deep cleaning");
  expect(valueOf("Status")).toBe("active");
  // What a new name changes, and what it does not.
  expect(
    screen.getByText(
      "A new name shows on every job and series of this service, those of the past as well. An invoice keeps the item it was generated with.",
    ),
  ).toBeDefined();
  fill("Name", "Spring cleaning");
  fill("Status", "inactive");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  // Back on the list, in the place it had.
  expect(await screen.findByText("Spring cleaning")).toBeDefined();
  expect(listed()).toEqual([
    "Regular cleaning",
    "Spring cleaning",
    "Move-in cleaning",
    "Move-out cleaning",
  ]);
  expect(within(rowOf("Spring cleaning")).getByText("Inactive")).toBeDefined();
  expect(requests.find((r) => r.method === "PATCH")?.body).toEqual({
    name: "Spring cleaning",
    active: false,
  });
});

test("shows the new name of a service on the jobs of a day already seen", async () => {
  // The calendar opens on November 2026.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 10, 12, 10) });
  const renamed: Service = { ...moveOutCleaning, name: "Moving out" };
  let saved = false;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /jobs": () =>
        json(200, [
          saved ? { ...bobVisit, service: serviceOf(renamed) } : bobVisit,
        ]),
      "GET /services": () =>
        json(
          200,
          saved
            ? [regularCleaning, deepCleaning, moveInCleaning, renamed]
            : services,
        ),
      [`GET /services/${moveOutCleaning.id}`]: () => json(200, moveOutCleaning),
      [`PATCH /services/${moveOutCleaning.id}`]: () => {
        saved = true;
        return json(200, renamed);
      },
    }),
  );
  // Nothing fetched is asked for again by itself: only what the change
  // makes stale.
  renderApp({ route: "/calendar/2026-11-17", keepFetched: true });

  expect(await screen.findByText("Move-out cleaning")).toBeDefined();
  fireEvent.click(screen.getByRole("link", { name: "Services" }));
  fireEvent.click(
    await screen.findByRole("link", { name: "Edit Move-out cleaning" }),
  );
  await screen.findByLabelText("Name");
  fill("Name", "Moving out");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await screen.findByRole("heading", { name: "Services" });

  // Back to the day, through the calendar.
  fireEvent.click(screen.getByRole("link", { name: "Calendar" }));
  fireEvent.click(await screen.findByText("Bob Sample"));
  await screen.findByRole("heading", { name: "Tuesday, November 17, 2026" });
  expect(await screen.findByText("Moving out")).toBeDefined();
  expect(
    requests.filter((r) =>
      r.url.endsWith("/jobs?from=2026-11-17&to=2026-11-17"),
    ),
  ).toHaveLength(2);
});

test("starts the invoice of a job seen before from the new name of its service", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 10, 12, 10) });
  const renamed: Service = { ...regularCleaning, name: "Standard cleaning" };
  const afterwards: Job = { ...aliceVisit, service: serviceOf(renamed) };
  let saved = false;
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /jobs": () => json(200, [saved ? afterwards : aliceVisit]),
      [`GET /jobs/${aliceVisit.id}`]: () =>
        json(200, saved ? afterwards : aliceVisit),
      "GET /services": () =>
        json(
          200,
          saved
            ? [renamed, deepCleaning, moveInCleaning, moveOutCleaning]
            : services,
        ),
      [`GET /services/${regularCleaning.id}`]: () => json(200, regularCleaning),
      [`PATCH /services/${regularCleaning.id}`]: () => {
        saved = true;
        return json(200, renamed);
      },
    }),
  );
  renderApp({
    route: `/jobs/${aliceVisit.id}/invoice/new`,
    keepFetched: true,
  });

  await screen.findByLabelText("Issue date");
  expect(valueOf("Item")).toBe("Regular cleaning");
  fireEvent.click(screen.getByRole("link", { name: "Services" }));
  fireEvent.click(
    await screen.findByRole("link", { name: "Edit Regular cleaning" }),
  );
  await screen.findByLabelText("Name");
  fill("Name", "Standard cleaning");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await screen.findByRole("heading", { name: "Services" });

  // Back to the form of its invoice, through the calendar and its day.
  fireEvent.click(screen.getByRole("link", { name: "Calendar" }));
  fireEvent.click(await screen.findByText("Alice Example"));
  fireEvent.click(
    await screen.findByRole("link", {
      name: "Generate invoice for Alice Example",
    }),
  );
  await screen.findByLabelText("Issue date");
  // The job was asked for again: what was kept of it had the name the
  // service was given up, which is no item to pick any more.
  expect(valueOf("Item")).toBe("Standard cleaning");
  expect(requestsOf(requests, "GET", `/jobs/${aliceVisit.id}`)).toHaveLength(2);
});

test("asks for the series again once a service has a new name", async () => {
  const renamed: Service = { ...regularCleaning, name: "Standard cleaning" };
  const requests = mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /recurring-series": () => json(200, series),
      "GET /services": () => json(200, services),
      [`GET /services/${regularCleaning.id}`]: () => json(200, regularCleaning),
      [`PATCH /services/${regularCleaning.id}`]: () => json(200, renamed),
    }),
  );
  renderApp({ route: "/recurring-series", keepFetched: true });

  await screen.findByRole("heading", { name: "Recurring series" });
  fireEvent.click(screen.getByRole("link", { name: "Services" }));
  fireEvent.click(
    await screen.findByRole("link", { name: "Edit Regular cleaning" }),
  );
  await screen.findByLabelText("Name");
  fill("Name", "Standard cleaning");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await screen.findByRole("heading", { name: "Services" });
  fireEvent.click(screen.getByRole("link", { name: "Recurring" }));

  await screen.findByRole("heading", { name: "Recurring series" });
  await waitFor(() => {
    expect(requestsOf(requests, "GET", "/recurring-series")).toHaveLength(2);
  });
});

test("shows the API's issue under the name of the service", async () => {
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "POST /services": () =>
        validationError([
          {
            path: "name",
            message: "Too small: expected string to have >=1 characters",
          },
        ]),
    }),
  );
  renderApp({ route: "/services/new" });

  await screen.findByLabelText("Name");
  // Not empty for the browser, and nothing once the API trims it.
  fill("Name", "  ");
  fireEvent.click(screen.getByRole("button", { name: "Add service" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Too small: expected string to have >=1 characters",
  );
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe(
    "true",
  );
  expect(valueOf("Name")).toBe("  ");
});

test("says when the service to edit does not exist", async () => {
  const id = "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d99";
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      [`GET /services/${id}`]: () =>
        apiError(404, "not_found", "Service not found"),
    }),
  );
  renderApp({ route: `/services/${id}/edit` });

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Service not found.",
  );
  expect(screen.getByRole("link", { name: "Back to services" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
});
