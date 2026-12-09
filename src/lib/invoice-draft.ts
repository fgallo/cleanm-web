import type { Invoice, InvoiceChanges, InvoiceInput } from "@/api/invoices.ts";
import type { Service } from "@/api/services.ts";
import {
  basisPointsToPercent,
  centsToDollars,
  dollarsToCents,
  emptyAsNull,
  hoursToMinutes,
  minutesToHours,
  optionalCentsToDollars,
  optionalDollarsToCents,
  percentToBasisPoints,
} from "@/lib/form.ts";
import { hourlyPriceCents } from "@/lib/job-template.ts";

// What an invoice is usually for: one of the organization's services, by
// the name it prints, picked so that nothing is typed. They are the
// services on offer, in the owner's order and each name once. One no longer
// offered is among them only when the invoice already reads as it
// (`startsAs`: the item it has, or the service of the job it is for).
export function usualItems(services: Service[], startsAs: string): string[] {
  return [
    ...new Set(
      services
        .filter((service) => service.active || service.name === startsAs)
        .map((service) => service.name),
    ),
  ];
}

// What a discount counts on the form: nothing, dollars or a percentage.
export const discountKinds = ["none", "amount", "percentage"] as const;
export type DiscountKind = (typeof discountKinds)[number];

// An invoice while it is typed. The item is a choice, and the discount one
// number and what it counts; the item as it prints and cents or basis
// points are what is sent.
export type InvoiceDraft = {
  issueDate: string;
  // Blank is due on receipt.
  dueDate: string;
  // One of the usual items, as it prints, or blank for none of them: the
  // item is then written out. No service has a blank name.
  item: string;
  // What the item is when it is none of the usual ones.
  otherItem: string;
  // Blank prints nothing next to the item.
  description: string;
  discountKind: DiscountKind;
  discount: string;
  discountDescription: string;
  notes: string;
};

// What an invoice copied from its job when it was generated, while it is
// corrected: the day of the visit, and hours and dollars as typed. Only an
// invoice that exists has these as fields.
export type PricingDraft = {
  serviceDate: string;
  hours: string;
  hourlyRate: string;
  // Blank charges by the hour.
  fixedPrice: string;
};

// The names the API gives these fields in its issues. The last four are
// the fields a page adds for an invoice that exists, through `children`.
export const invoiceFieldNames = [
  "issueDate",
  "dueDate",
  "item",
  "description",
  "fixedDiscountCents",
  "discountBasisPoints",
  "discountDescription",
  "notes",
  "serviceDate",
  "durationMinutes",
  "hourlyRateCents",
  "fixedPriceCents",
] as const;

// The item a form starts with: picked when it reads as one of the usual
// ones (`items`), written out otherwise.
function itemOf(
  item: string,
  items: string[],
): Pick<InvoiceDraft, "item" | "otherItem"> {
  return items.includes(item)
    ? { item, otherItem: "" }
    : { item: "", otherItem: item };
}

// A new invoice is issued today and due on receipt, for the service the job
// is of (`item`, its name), with no discount: what the API gives one sent
// with the job alone.
export function newInvoiceDraft(
  item: string,
  items: string[],
  today: string,
): InvoiceDraft {
  return {
    issueDate: today,
    dueDate: "",
    ...itemOf(item, items),
    description: "",
    discountKind: "none",
    discount: "",
    discountDescription: "",
    notes: "",
  };
}

// An invoice that exists, as its form starts from it. The item is picked
// again when it reads as one of the usual ones, and written out otherwise.
export function toDraft(invoice: Invoice, items: string[]): InvoiceDraft {
  // An amount or a share of nothing is no discount.
  const amountOff = invoice.fixedDiscountCents ?? 0;
  const shareOff = invoice.discountBasisPoints ?? 0;
  return {
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate ?? "",
    ...itemOf(invoice.item, items),
    description: invoice.description ?? "",
    discountKind:
      amountOff !== 0 ? "amount" : shareOff !== 0 ? "percentage" : "none",
    discount:
      amountOff !== 0
        ? centsToDollars(amountOff)
        : shareOff !== 0
          ? basisPointsToPercent(shareOff)
          : "",
    discountDescription: invoice.discountDescription ?? "",
    notes: invoice.notes ?? "",
  };
}

export function fromDraft(draft: InvoiceDraft): InvoiceInput {
  return {
    issueDate: draft.issueDate,
    dueDate: draft.dueDate === "" ? null : draft.dueDate,
    item: draft.item === "" ? draft.otherItem : draft.item,
    description: emptyAsNull(draft.description),
    // One form of discount at most: the API refuses both.
    fixedDiscountCents:
      draft.discountKind === "amount" ? dollarsToCents(draft.discount) : null,
    discountBasisPoints:
      draft.discountKind === "percentage"
        ? percentToBasisPoints(draft.discount)
        : null,
    // What describes a discount goes with it.
    discountDescription:
      draft.discountKind === "none"
        ? null
        : emptyAsNull(draft.discountDescription),
    notes: emptyAsNull(draft.notes),
  };
}

export function toPricingDraft(invoice: Invoice): PricingDraft {
  return {
    serviceDate: invoice.serviceDate,
    hours: minutesToHours(invoice.durationMinutes),
    hourlyRate: centsToDollars(invoice.hourlyRateCents),
    fixedPrice: optionalCentsToDollars(invoice.fixedPriceCents),
  };
}

export function fromPricingDraft(
  draft: PricingDraft,
): Pick<
  InvoiceChanges,
  "serviceDate" | "durationMinutes" | "hourlyRateCents" | "fixedPriceCents"
> {
  return {
    serviceDate: draft.serviceDate,
    durationMinutes: hoursToMinutes(draft.hours),
    hourlyRateCents: dollarsToCents(draft.hourlyRate),
    fixedPriceCents: optionalDollarsToCents(draft.fixedPrice),
  };
}

// What the invoice charges before the discount and the tax, as the API
// derives it: the agreed price, otherwise the hourly rate x the hours.
// Unknown while what it is computed from is blank.
export function subtotalCents(draft: PricingDraft): number | null {
  return optionalDollarsToCents(draft.fixedPrice) ?? hourlyPriceCents(draft);
}
