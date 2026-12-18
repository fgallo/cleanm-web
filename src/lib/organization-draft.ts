import type {
  OrganizationInput,
  OrganizationSettings,
} from "@/api/organization.ts";
import {
  basisPointsToPercent,
  emptyAsNull,
  percentToBasisPoints,
} from "@/lib/form.ts";

// The settings while they are typed: every field as text, the tax rate as
// a percentage. Basis points and `null` for what is left blank are what is
// sent.
export type OrganizationDraft = {
  name: string;
  phone: string;
  email: string;
  website: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  taxName: string;
  taxRate: string;
  taxRegistrationNumber: string;
  paymentInstructions: string;
  nextInvoiceNumber: string;
  timezone: string;
};

// The names the API gives these fields in its issues.
export const organizationFieldNames = [
  "name",
  "phone",
  "email",
  "website",
  "addressLine1",
  "addressLine2",
  "city",
  "province",
  "postalCode",
  "country",
  "taxName",
  "taxRateBasisPoints",
  "taxRegistrationNumber",
  "paymentInstructions",
  "nextInvoiceNumber",
  "timezone",
] as const;

export function toDraft(settings: OrganizationSettings): OrganizationDraft {
  return {
    name: settings.name,
    phone: settings.phone ?? "",
    email: settings.email ?? "",
    website: settings.website ?? "",
    addressLine1: settings.addressLine1 ?? "",
    addressLine2: settings.addressLine2 ?? "",
    city: settings.city ?? "",
    province: settings.province ?? "",
    postalCode: settings.postalCode ?? "",
    country: settings.country,
    taxName: settings.taxName ?? "",
    taxRate: basisPointsToPercent(settings.taxRateBasisPoints),
    taxRegistrationNumber: settings.taxRegistrationNumber ?? "",
    paymentInstructions: settings.paymentInstructions ?? "",
    nextInvoiceNumber: String(settings.nextInvoiceNumber),
    timezone: settings.timezone,
  };
}

export function fromDraft(draft: OrganizationDraft): OrganizationInput {
  return {
    name: draft.name,
    phone: emptyAsNull(draft.phone),
    email: emptyAsNull(draft.email),
    website: emptyAsNull(draft.website),
    addressLine1: emptyAsNull(draft.addressLine1),
    addressLine2: emptyAsNull(draft.addressLine2),
    city: emptyAsNull(draft.city),
    province: emptyAsNull(draft.province),
    postalCode: emptyAsNull(draft.postalCode),
    country: draft.country,
    taxName: emptyAsNull(draft.taxName),
    taxRateBasisPoints: percentToBasisPoints(draft.taxRate),
    taxRegistrationNumber: emptyAsNull(draft.taxRegistrationNumber),
    paymentInstructions: emptyAsNull(draft.paymentInstructions),
    nextInvoiceNumber: Number(draft.nextInvoiceNumber),
    timezone: draft.timezone,
  };
}

// The time zones to pick from, by their IANA names: those the browser
// knows, and the one the organization is in when the browser does not list
// it, as a service a job is of stays among those on offer. The API checks
// against the same database of zones.
export function timeZones(current: string): string[] {
  const known = Intl.supportedValuesOf("timeZone");
  return known.includes(current) ? known : [current, ...known];
}

// "America/Los Angeles": the name of a zone with its words apart.
export function timeZoneLabel(timeZone: string): string {
  return timeZone.replaceAll("_", " ");
}
