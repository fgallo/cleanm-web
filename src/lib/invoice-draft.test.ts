import { expect, test } from "vitest";

import {
  fromDraft,
  newInvoiceDraft,
  toDraft,
  usualItems,
} from "./invoice-draft.ts";
import {
  aliceInvoice,
  deepCleaning,
  moveOutCleaning,
  regularCleaning,
  services,
} from "@/test/fixtures.ts";

test("offers as items the names of the services on offer, in their order", () => {
  // Move-in cleanings are no longer offered.
  expect(usualItems(services, "Regular cleaning")).toEqual([
    "Regular cleaning",
    "Deep cleaning",
    "Move-out cleaning",
  ]);
  // Nor is what an invoice reads as when no service is named so.
  expect(usualItems(services, "Oven and fridge")).toEqual([
    "Regular cleaning",
    "Deep cleaning",
    "Move-out cleaning",
  ]);
});

test("offers a service no longer offered to the invoice that reads as it", () => {
  expect(usualItems(services, "Move-in cleaning")).toEqual([
    "Regular cleaning",
    "Deep cleaning",
    "Move-in cleaning",
    "Move-out cleaning",
  ]);
});

test("offers a name once when two services have it", () => {
  const again = { ...moveOutCleaning, name: regularCleaning.name };
  expect(
    usualItems([regularCleaning, deepCleaning, again], "Regular cleaning"),
  ).toEqual(["Regular cleaning", "Deep cleaning"]);
});

test("offers nothing to pick while the business has no service", () => {
  expect(usualItems([], "Regular cleaning")).toEqual([]);
});

test("picks the item a form starts with when it is one of the usual ones", () => {
  const items = usualItems(services, "Deep cleaning");
  const draft = newInvoiceDraft("Deep cleaning", items, "2026-11-17");

  expect(draft).toMatchObject({ item: "Deep cleaning", otherItem: "" });
  expect(fromDraft(draft).item).toBe("Deep cleaning");
  expect(
    toDraft({ ...aliceInvoice, item: "Deep cleaning" }, items),
  ).toMatchObject({ item: "Deep cleaning", otherItem: "" });
});

test("writes out the item a form starts with when it is none of them", () => {
  // No service is named so, as with one renamed since.
  const items = usualItems(services, "Window cleaning");
  const draft = newInvoiceDraft("Window cleaning", items, "2026-11-17");

  expect(draft).toMatchObject({ item: "", otherItem: "Window cleaning" });
  // What the form had is what it sends back.
  expect(fromDraft(draft).item).toBe("Window cleaning");
  expect(
    toDraft({ ...aliceInvoice, item: "Oven and fridge" }, items),
  ).toMatchObject({ item: "", otherItem: "Oven and fridge" });
});
