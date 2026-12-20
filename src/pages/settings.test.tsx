import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import type { OrganizationSettings } from "@/api/organization.ts";
import {
  apiError,
  json,
  mockApi,
  networkFailure,
  noContent,
  routes,
  validationError,
  type ApiRequest,
} from "@/test/api.ts";
import { organizationSettings, session } from "@/test/fixtures.ts";
import { renderApp } from "@/test/render.tsx";

afterEach(() => {
  vi.useRealTimers();
});

// The same organization once it has a logo.
const withLogo: OrganizationSettings = {
  ...organizationSettings,
  hasLogo: true,
  updatedAt: "2026-12-14T15:00:00.000Z",
};

// A business that has only what the API asks of one, and charges no tax.
const bare: OrganizationSettings = {
  ...organizationSettings,
  addressLine1: null,
  addressLine2: null,
  city: null,
  province: null,
  postalCode: null,
  phone: null,
  email: null,
  website: null,
  paymentInstructions: null,
  taxName: null,
  taxRateBasisPoints: 0,
  taxRegistrationNumber: null,
  nextInvoiceNumber: 1,
  lastInvoiceNumber: 0,
};

function picture(type = "image/png"): File {
  return new File(["not really a picture"], "logo", { type });
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function field(label: string): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function pick(label: string, file: File) {
  fireEvent.change(screen.getByLabelText(label), {
    target: { files: [file] },
  });
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

function requestsOf(
  requests: ApiRequest[],
  method: string,
  path: string,
): ApiRequest[] {
  return requests.filter((r) => r.method === method && r.path === path);
}

// An API that keeps the settings: it answers a change with the settings as
// they are then, and gives them back when asked again.
function keeping(settings: OrganizationSettings) {
  let current = settings;
  return {
    set(next: OrganizationSettings) {
      current = next;
    },
    answers: {
      "GET /auth/me": () => json(200, session),
      "GET /organization": () => json(200, current),
      "PATCH /organization": (request: ApiRequest) => {
        current = {
          ...current,
          ...(request.body as Partial<OrganizationSettings>),
          updatedAt: "2026-12-15T16:00:00.000Z",
        };
        return json(200, current);
      },
    },
  };
}

test("shows the settings from the menu, the business as an invoice prints it", async () => {
  mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/" });

  const link = await screen.findByRole("link", { name: "Settings" });
  fireEvent.click(link);

  expect(
    await screen.findByRole("heading", { name: "Settings" }),
  ).toBeDefined();
  expect(link.getAttribute("aria-current")).toBe("page");
  const business = (await screen.findByText("100 Example St")).closest(
    "address",
  );
  expect(
    Array.from(business?.children ?? [], (line) => line.textContent),
  ).toEqual([
    "Example Cleaning",
    "100 Example St",
    "Suite 4",
    "Toronto, ON M5V 2T6",
    "416-555-0100",
    "hello@example.com",
    "www.example.com",
  ]);
  expect(screen.getByText("HST (13%)")).toBeDefined();
  expect(screen.getByText("HST No. 123456789 RT0001")).toBeDefined();
  expect(
    screen.getByText("Interac e-Transfer: hello@example.com"),
  ).toBeDefined();
  expect(screen.getByText("#13")).toBeDefined();
  expect(screen.getByText("America/Toronto")).toBeDefined();
  expect(screen.getByText("No logo yet.")).toBeDefined();
  expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe(
    "/settings/edit",
  );
});

test("lists only what is set, and says when no tax is charged", async () => {
  mockApi(routes(keeping(bare).answers));
  renderApp({ route: "/settings" });

  const business = (
    await screen.findByText("Example Cleaning", { selector: "address *" })
  ).closest("address");
  expect(
    Array.from(business?.children ?? [], (line) => line.textContent),
  ).toEqual(["Example Cleaning"]);
  expect(screen.getByText("No tax is charged")).toBeDefined();
  expect(screen.queryByText(/ No\. /)).toBeNull();
  expect(screen.getByText("None")).toBeDefined();
  expect(screen.getByText("#1")).toBeDefined();
});

test("puts together the parts of the city line that are set", async () => {
  mockApi(
    routes(
      keeping({ ...bare, city: "Toronto", postalCode: "M5V 2T6" }).answers,
    ),
  );
  renderApp({ route: "/settings" });

  expect(await screen.findByText("Toronto M5V 2T6")).toBeDefined();
});

test("reads the name of a time zone with its words apart", async () => {
  mockApi(
    routes(
      keeping({ ...organizationSettings, timezone: "America/Los_Angeles" })
        .answers,
    ),
  );
  renderApp({ route: "/settings" });

  expect(await screen.findByText("America/Los Angeles")).toBeDefined();
});

test("offers to try again when the settings fail to load", async () => {
  mockApi(
    routes({
      "GET /auth/me": () => json(200, session),
      "GET /organization": () => networkFailure(),
    }),
  );
  renderApp({ route: "/settings" });

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
  // Nothing to edit before there is something to start from.
  expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
});

test("uploads the logo as soon as it is picked, and shows it", async () => {
  const requests = mockApi(
    routes({
      ...keeping(organizationSettings).answers,
      "PUT /organization/logo": () => json(200, withLogo),
    }),
  );
  renderApp({ route: "/settings" });

  await screen.findByText("No logo yet.");
  expect(field("Upload logo").accept).toBe("image/png,image/jpeg");
  const file = picture();
  pick("Upload logo", file);

  const logo = await screen.findByRole("img", {
    name: "Logo of Example Cleaning",
  });
  expect(logo.getAttribute("src")).toBe(
    "http://api.test/organization/logo?v=2026-12-14T15%3A00%3A00.000Z",
  );
  expect(screen.queryByText("No logo yet.")).toBeNull();
  expect(screen.getByLabelText("Replace logo")).toBeDefined();
  const uploads = requestsOf(requests, "PUT", "/organization/logo");
  expect(uploads).toHaveLength(1);
  expect(uploads[0]?.contentType).toBe("image/png");
  expect(uploads[0]?.body).toBe(file);
  // The answer was the settings: they are not asked for again.
  expect(requestsOf(requests, "GET", "/organization")).toHaveLength(1);
});

test("asks for the image again once the logo was replaced", async () => {
  const replaced = { ...withLogo, updatedAt: "2026-12-15T09:30:00.000Z" };
  mockApi(
    routes({
      ...keeping(withLogo).answers,
      "PUT /organization/logo": () => json(200, replaced),
    }),
  );
  renderApp({ route: "/settings" });

  const logo = await screen.findByRole("img");
  const before = logo.getAttribute("src");
  pick("Replace logo", picture("image/jpeg"));

  await waitFor(() => {
    expect(screen.getByRole("img").getAttribute("src")).toBe(
      "http://api.test/organization/logo?v=2026-12-15T09%3A30%3A00.000Z",
    );
  });
  expect(before).not.toBe(screen.getByRole("img").getAttribute("src"));
});

test("removes the logo after asking twice", async () => {
  const kept = keeping(withLogo);
  const requests = mockApi(
    routes({
      ...kept.answers,
      "DELETE /organization/logo": () => {
        kept.set(organizationSettings);
        return noContent();
      },
    }),
  );
  renderApp({ route: "/settings" });

  fireEvent.click(await screen.findByRole("button", { name: "Remove logo" }));
  expect(screen.getByText("Remove the logo from every invoice?")).toBeDefined();
  // Changing one's mind sends nothing.
  fireEvent.click(screen.getByRole("button", { name: "Keep it" }));
  expect(screen.queryByText("Remove the logo from every invoice?")).toBeNull();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(requestsOf(requests, "DELETE", "/organization/logo")).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: "Remove logo" }));
  fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));

  expect(await screen.findByText("No logo yet.")).toBeDefined();
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.queryByText("Remove the logo from every invoice?")).toBeNull();
  expect(screen.queryByRole("button", { name: "Remove logo" })).toBeNull();
  expect(requestsOf(requests, "DELETE", "/organization/logo")).toHaveLength(1);
  // The API answers a delete with nothing: the settings are asked for again.
  expect(requestsOf(requests, "GET", "/organization")).toHaveLength(2);
});

test.each([
  {
    refusal: "too large an image",
    answer: () =>
      apiError(413, "payload_too_large", "Request body is too large"),
    says: "The image is larger than 1 MB, the most a logo can be.",
  },
  {
    refusal: "a file of another type",
    answer: () =>
      apiError(
        415,
        "unsupported_media_type",
        "Send the image as the request body, as image/png or image/jpeg",
      ),
    says: "The logo has to be a PNG or JPEG image.",
  },
  {
    refusal: "a file that is not the image it says it is",
    answer: () =>
      validationError([{ path: "body", message: "Not a image/png image" }]),
    says: "Not a image/png image",
  },
])("says why the API did not take $refusal", async ({ answer, says }) => {
  mockApi(
    routes({
      ...keeping(organizationSettings).answers,
      "PUT /organization/logo": answer,
    }),
  );
  renderApp({ route: "/settings" });

  await screen.findByText("No logo yet.");
  pick("Upload logo", picture());

  expect((await screen.findByRole("alert")).textContent).toBe(says);
  expect(screen.getByText("No logo yet.")).toBeDefined();
  // Still there to pick another file.
  expect(field("Upload logo").disabled).toBe(false);
});

test("says when the logo could not be removed, and keeps it", async () => {
  mockApi(
    routes({
      ...keeping(withLogo).answers,
      "DELETE /organization/logo": () => networkFailure(),
    }),
  );
  renderApp({ route: "/settings" });

  fireEvent.click(await screen.findByRole("button", { name: "Remove logo" }));
  fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  expect(screen.getByRole("img")).toBeDefined();
});

test("starts the form from the settings", async () => {
  mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings" });

  fireEvent.click(await screen.findByRole("link", { name: "Edit" }));

  expect(
    await screen.findByRole("heading", { name: "Edit settings" }),
  ).toBeDefined();
  await screen.findByLabelText("Name");
  expect(
    [
      "Name",
      "Phone",
      "Email",
      "Website",
      "Street address",
      "Unit or suite",
      "City",
      "Province",
      "Postal code",
      "Country",
      "Tax name",
      "Tax rate (%)",
      "Tax registration number",
      "Payment instructions",
      "Next invoice number",
      "Time zone",
    ].map((label) => field(label).value),
  ).toEqual([
    "Example Cleaning",
    "416-555-0100",
    "hello@example.com",
    "www.example.com",
    "100 Example St",
    "Suite 4",
    "Toronto",
    "ON",
    "M5V 2T6",
    "CA",
    "HST",
    "13",
    "123456789 RT0001",
    "Interac e-Transfer: hello@example.com",
    "13",
    "America/Toronto",
  ]);
  // The browser itself keeps the next number above the last one issued.
  expect(field("Next invoice number").min).toBe("13");
  expect(
    screen.getByText(
      "The last one issued is #12, and a number is never given twice.",
    ),
  ).toBeDefined();
});

test("starts a business with nothing set from blank fields", async () => {
  mockApi(routes(keeping(bare).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  expect(field("Website").value).toBe("");
  expect(field("Tax rate (%)").value).toBe("0");
  expect(field("Next invoice number").min).toBe("1");
  expect(screen.getByText(/^No invoice was issued yet\./)).toBeDefined();
});

test("sends only what changed and returns to the settings", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  fill("Tax rate (%)", "5");
  fill("Tax name", "GST");
  fill("Website", "  ");
  fill("Next invoice number", "100");
  save();

  expect(
    await screen.findByRole("heading", { name: "Settings" }),
  ).toBeDefined();
  expect(await screen.findByText("GST (5%)")).toBeDefined();
  expect(screen.getByText("#100")).toBeDefined();
  expect(screen.queryByText("www.example.com")).toBeNull();
  // Basis points for the rate, `null` for what was left blank.
  expect(
    requestsOf(requests, "PATCH", "/organization").map((r) => r.body),
  ).toEqual([
    {
      taxName: "GST",
      taxRateBasisPoints: 500,
      website: null,
      nextInvoiceNumber: 100,
    },
  ]);
});

test("sends nothing when nothing changed", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  save();

  expect(
    await screen.findByRole("heading", { name: "Settings" }),
  ).toBeDefined();
  expect(requestsOf(requests, "PATCH", "/organization")).toEqual([]);
});

test("leaves the settings as they were when the form is cancelled", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  fill("Name", "Another Name");
  fireEvent.click(screen.getByRole("link", { name: "Cancel" }));

  expect(
    await screen.findByRole("heading", { name: "Settings" }),
  ).toBeDefined();
  expect(await screen.findByText("100 Example St")).toBeDefined();
  expect(requestsOf(requests, "PATCH", "/organization")).toEqual([]);
});

test("shows a new name in the header without asking who is signed in", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  expect(screen.getByText("Ana Example · Example Cleaning")).toBeDefined();
  fill("Name", "Sparkle Homes");
  save();

  expect(await screen.findByText("Ana Example · Sparkle Homes")).toBeDefined();
  expect(requestsOf(requests, "GET", "/auth/me")).toHaveLength(1);
});

test("counts today in the new time zone once it is saved", async () => {
  // The evening of November 30 in Toronto, the afternoon of December 1 in
  // Auckland.
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-12-01T03:00:00Z"),
  });
  const requests = mockApi(
    routes({
      ...keeping(organizationSettings).answers,
      "GET /invoices": () => json(200, []),
    }),
  );
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  fill("Time zone", "Pacific/Auckland");
  save();

  expect(await screen.findByText("Pacific/Auckland")).toBeDefined();
  expect(
    requestsOf(requests, "PATCH", "/organization").map((r) => r.body),
  ).toEqual([{ timezone: "Pacific/Auckland" }]);
  // The list of invoices opens on the month the business is in.
  fireEvent.click(screen.getByRole("link", { name: "Invoices" }));
  await screen.findByRole("heading", { name: "Invoices" });
  await waitFor(() => {
    expect(requests.findLast((r) => r.path === "/invoices")?.url).toBe(
      "http://api.test/invoices?from=2026-12-01&to=2026-12-31",
    );
  });
});

test("offers the zone the organization is in even when the browser does not list it", async () => {
  mockApi(
    routes(
      keeping({ ...organizationSettings, timezone: "Mars/Olympus_Mons" })
        .answers,
    ),
  );
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  expect(field("Time zone").value).toBe("Mars/Olympus_Mons");
  expect(
    screen.getByRole<HTMLOptionElement>("option", {
      name: "Mars/Olympus Mons",
    }).selected,
  ).toBe(true);
  // With its words apart, like the others.
  expect(
    screen.getByRole<HTMLOptionElement>("option", {
      name: "America/Los Angeles",
    }).value,
  ).toBe("America/Los_Angeles");
});

test("does not send a number that was not touched, whatever became of it meanwhile", async () => {
  const kept = keeping(organizationSettings);
  const requests = mockApi(routes(kept.answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  // An invoice was generated in another tab, and the browser comes back to
  // this one: what is on screen is asked for again.
  kept.set({
    ...organizationSettings,
    nextInvoiceNumber: 14,
    lastInvoiceNumber: 13,
  });
  window.dispatchEvent(new Event("visibilitychange"));
  await waitFor(() => {
    expect(requestsOf(requests, "GET", "/organization")).toHaveLength(2);
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  // What was typed, and what was not, is the form's own.
  expect(field("Next invoice number").value).toBe("13");
  fill("Phone", "416-555-0199");
  save();

  expect(await screen.findByText("416-555-0199")).toBeDefined();
  expect(
    requestsOf(requests, "PATCH", "/organization").map((r) => r.body),
  ).toEqual([{ phone: "416-555-0199" }]);
  expect(screen.getByText("#14")).toBeDefined();
});

test("shows under each field what the API refused of it", async () => {
  const requests = mockApi(
    routes({
      ...keeping(organizationSettings).answers,
      "PATCH /organization": () =>
        validationError([
          {
            path: "nextInvoiceNumber",
            message: "Must be greater than 12, the last invoice number issued",
          },
          { path: "taxRateBasisPoints", message: "Too big" },
          { path: "timezone", message: "Must be an IANA time zone" },
          { path: "paymentInstructions", message: "Too long" },
        ]),
    }),
  );
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  fill("Name", "Sparkle Homes");
  save();

  expect(
    await screen.findByText(
      "Must be greater than 12, the last invoice number issued",
    ),
  ).toBeDefined();
  expect(field("Next invoice number").getAttribute("aria-invalid")).toBe(
    "true",
  );
  expect(field("Tax rate (%)").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText("Too big")).toBeDefined();
  expect(field("Time zone").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText("Must be an IANA time zone")).toBeDefined();
  expect(field("Payment instructions").getAttribute("aria-invalid")).toBe(
    "true",
  );
  expect(field("Name").getAttribute("aria-invalid")).toBe("false");
  // Every issue has its field: nothing is repeated below them.
  expect(screen.getAllByRole("alert")).toHaveLength(4);
  // The form stays, with what was typed.
  expect(screen.getByRole("heading", { name: "Edit settings" })).toBeDefined();
  expect(field("Name").value).toBe("Sparkle Homes");
  expect(requestsOf(requests, "PATCH", "/organization")).toHaveLength(1);
});

test("says below the fields what is not about one of them", async () => {
  mockApi(
    routes({
      ...keeping(organizationSettings).answers,
      "PATCH /organization": () => networkFailure(),
    }),
  );
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  fill("Name", "Sparkle Homes");
  save();

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  expect(field("Name").value).toBe("Sparkle Homes");
});

test("holds back a form without what the API asks of a business", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit" });

  await screen.findByLabelText("Name");
  expect(
    ["Name", "Country", "Tax rate (%)", "Next invoice number"].map(
      (label) => field(label).required,
    ),
  ).toEqual([true, true, true, true]);
  expect(field("Website").required).toBe(false);
  expect(field("Email").type).toBe("email");
  const rate = field("Tax rate (%)");
  expect([rate.min, rate.max, rate.step]).toEqual(["0", "100", "0.01"]);
  fill("Name", "");
  expect(field("Name").validity.valueMissing).toBe(true);
  // A number the API gave already is refused before it is sent.
  fill("Next invoice number", "12");
  expect(field("Next invoice number").validity.rangeUnderflow).toBe(true);
  save();

  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(requestsOf(requests, "PATCH", "/organization")).toEqual([]);
  expect(screen.getByRole("heading", { name: "Edit settings" })).toBeDefined();
});

test("asks for the settings again each time they open", async () => {
  const kept = keeping(organizationSettings);
  mockApi(routes({ ...kept.answers, "GET /clients": () => json(200, []) }));
  // Even where what was fetched is kept: generating an invoice moves the
  // numbers, and no page marks the settings stale.
  renderApp({ route: "/settings", keepFetched: true });

  expect(await screen.findByText("#13")).toBeDefined();
  fireEvent.click(screen.getByRole("link", { name: "Clients" }));
  await screen.findByRole("heading", { name: "Clients" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  kept.set({
    ...organizationSettings,
    nextInvoiceNumber: 14,
    lastInvoiceNumber: 13,
  });
  fireEvent.click(screen.getByRole("link", { name: "Settings" }));

  expect(await screen.findByText("#14")).toBeDefined();
});

test("shows what was saved without asking for it again", async () => {
  const requests = mockApi(routes(keeping(organizationSettings).answers));
  renderApp({ route: "/settings/edit", keepFetched: true });

  await screen.findByLabelText("Name");
  fill("Phone", "416-555-0199");
  save();

  expect(await screen.findByText("416-555-0199")).toBeDefined();
  expect(requestsOf(requests, "GET", "/organization")).toHaveLength(1);
});

test("offers to remove a logo uploaded after another was removed", async () => {
  const kept = keeping(withLogo);
  mockApi(
    routes({
      ...kept.answers,
      "DELETE /organization/logo": () => {
        kept.set(organizationSettings);
        return noContent();
      },
      "PUT /organization/logo": () => json(200, withLogo),
    }),
  );
  renderApp({ route: "/settings" });

  fireEvent.click(await screen.findByRole("button", { name: "Remove logo" }));
  fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));
  await screen.findByText("No logo yet.");
  pick("Upload logo", picture());

  // The button, not the question that was answered for the other logo.
  expect(
    await screen.findByRole("button", { name: "Remove logo" }),
  ).toBeDefined();
  expect(screen.queryByText("Remove the logo from every invoice?")).toBeNull();
});

test("forgets what the last attempt said once another starts", async () => {
  let refuse = true;
  mockApi(
    routes({
      ...keeping(withLogo).answers,
      "PUT /organization/logo": () =>
        refuse
          ? apiError(413, "payload_too_large", "Request body is too large")
          : json(200, withLogo),
      "DELETE /organization/logo": () => networkFailure(),
    }),
  );
  renderApp({ route: "/settings" });

  await screen.findByRole("img");
  pick("Replace logo", picture());
  expect((await screen.findByRole("alert")).textContent).toContain("1 MB");
  // Asking to remove it is another attempt.
  fireEvent.click(screen.getByRole("button", { name: "Remove logo" }));
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not reach the API",
  );
  // And so is picking a file.
  refuse = false;
  pick("Replace logo", picture());
  await waitFor(() => {
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
