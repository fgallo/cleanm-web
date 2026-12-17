import { queryOptions } from "@tanstack/react-query";

import { apiUrl, del, get, patch, putFile } from "./client.ts";

// The shape GET /organization returns: the settings of the signed-in user's
// organization, which the session carries only the name and the time zone
// of. They are what an invoice copies when it is generated (who issues it,
// the tax), so a change reaches the invoices generated from then on.
export type OrganizationSettings = {
  id: string;
  name: string;
  // An IANA name, such as "America/Toronto".
  timezone: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  // ISO 3166-1 alpha-2, such as "CA".
  country: string;
  phone: string | null;
  email: string | null;
  // Printed as it is, such as "www.example.com".
  website: string | null;
  paymentInstructions: string | null;
  taxName: string | null;
  // 1300 is 13%; 0 is no tax.
  taxRateBasisPoints: number;
  taxRegistrationNumber: string | null;
  // The number the next invoice gets.
  nextInvoiceNumber: number;
  // The highest number ever issued, 0 before the first invoice. The next
  // one stays above it, so a number is never given twice.
  lastInvoiceNumber: number;
  // The image itself is at `logoUrl`.
  hasLogo: boolean;
  createdAt: string;
  updatedAt: string;
};

// What the settings form holds: every setting that can be changed.
export type OrganizationInput = Omit<
  OrganizationSettings,
  "id" | "lastInvoiceNumber" | "hasLogo" | "createdAt" | "updatedAt"
>;

export const organizationKeys = {
  all: ["organization"] as const,
  settings: () => [...organizationKeys.all, "settings"] as const,
};

// GET /organization. Generating an invoice moves the numbers in the
// answer, and the form of the settings copies them when it opens, so the
// answer is not kept once nothing shows it (`gcTime`): the pages of the
// settings ask again each time one opens, and the page that generates an
// invoice does not have to know they exist.
export const organizationQueryOptions = queryOptions({
  queryKey: organizationKeys.settings(),
  queryFn: () => get<OrganizationSettings>("/organization"),
  gcTime: 0,
});

// The settings as the form sends them: what `updateOrganization` compares
// with.
export function toOrganizationInput(
  settings: OrganizationSettings,
): OrganizationInput {
  return {
    name: settings.name,
    timezone: settings.timezone,
    addressLine1: settings.addressLine1,
    addressLine2: settings.addressLine2,
    city: settings.city,
    province: settings.province,
    postalCode: settings.postalCode,
    country: settings.country,
    phone: settings.phone,
    email: settings.email,
    website: settings.website,
    paymentInstructions: settings.paymentInstructions,
    taxName: settings.taxName,
    taxRateBasisPoints: settings.taxRateBasisPoints,
    taxRegistrationNumber: settings.taxRegistrationNumber,
    nextInvoiceNumber: settings.nextInvoiceNumber,
  };
}

// Sends only the settings that changed. The next invoice number above all:
// left as it was, it is not sent, so an invoice generated while the form
// was open does not make the API refuse the number the form still shows.
export function updateOrganization(
  settings: OrganizationSettings,
  input: OrganizationInput,
): Promise<OrganizationSettings> {
  const current = toOrganizationInput(settings);
  const changes = Object.fromEntries(
    Object.entries(input).filter(
      ([field, value]) => value !== current[field as keyof OrganizationInput],
    ),
  );
  // Nothing to ask of the API, which takes no empty update either.
  if (Object.keys(changes).length === 0) {
    return Promise.resolve(settings);
  }
  return patch<OrganizationSettings>("/organization", changes);
}

// The types of image the API takes as a logo, for the field that picks the
// file. It checks the size and the image itself.
export const logoTypes = ["image/png", "image/jpeg"] as const;

// PUT /organization/logo, with the image as the body. The answer is the
// settings, which then say there is a logo.
export function uploadLogo(file: File): Promise<OrganizationSettings> {
  return putFile<OrganizationSettings>("/organization/logo", file);
}

export function deleteLogo(): Promise<void> {
  return del("/organization/logo");
}

// Where the API serves the logo. An address for an `<img>`, not for
// `fetch`: the browser sends the session cookie with it, since the client
// and the API share a site. The browser would keep showing the image it
// has for an address, so the address changes with the settings: a logo
// that was replaced is asked for again.
export function logoUrl(settings: OrganizationSettings): string {
  return `${apiUrl}/organization/logo?v=${encodeURIComponent(settings.updatedAt)}`;
}
