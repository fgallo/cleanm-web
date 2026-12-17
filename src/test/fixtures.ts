import type { Session } from "@/api/auth.ts";
import type { Client } from "@/api/clients.ts";
import type { Helper } from "@/api/helpers.ts";
import type { Invoice, InvoiceSummary } from "@/api/invoices.ts";
import type { Job } from "@/api/jobs.ts";
import type { OrganizationSettings } from "@/api/organization.ts";
import type { Property } from "@/api/properties.ts";
import type { RecurringSeries } from "@/api/recurring-series.ts";
import type { MonthRevenue, Revenue } from "@/api/revenue.ts";
import type { Service } from "@/api/services.ts";

// Invented, like the API's seed data.
export const session: Session = {
  user: {
    id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d01",
    organizationId: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d00",
    email: "ana@example.com",
    name: "Ana Example",
  },
  organization: {
    id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d00",
    name: "Example Cleaning",
    timezone: "America/Toronto",
  },
};

// The settings of that organization: registered for HST, with twelve
// invoices issued and no logo yet.
export const organizationSettings: OrganizationSettings = {
  id: session.organization.id,
  name: session.organization.name,
  timezone: session.organization.timezone,
  addressLine1: "100 Example St",
  addressLine2: "Suite 4",
  city: "Toronto",
  province: "ON",
  postalCode: "M5V 2T6",
  country: "CA",
  phone: "416-555-0100",
  email: "hello@example.com",
  website: "www.example.com",
  paymentInstructions: "Interac e-Transfer: hello@example.com",
  taxName: "HST",
  taxRateBasisPoints: 1300,
  taxRegistrationNumber: "123456789 RT0001",
  nextInvoiceNumber: 13,
  lastInvoiceNumber: 12,
  hasLogo: false,
  createdAt: "2026-10-01T13:00:00.000Z",
  updatedAt: "2026-10-01T13:00:00.000Z",
};

export const alice: Client = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d10",
  name: "Alice Example",
  email: "alice@example.com",
  phone: "416-555-0101",
  createdAt: "2026-10-01T14:00:00.000Z",
  updatedAt: "2026-10-01T14:00:00.000Z",
};

export const bob: Client = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d11",
  name: "Bob Sample",
  email: null,
  phone: null,
  createdAt: "2026-10-02T15:30:00.000Z",
  updatedAt: "2026-10-02T15:30:00.000Z",
};

export const clients: Client[] = [alice, bob];

export const aliceUnit: Property = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d20",
  clientId: alice.id,
  addressLine1: "456 Sample Ave",
  addressLine2: "Unit 2",
  city: "Toronto",
  province: "ON",
  postalCode: "M4B 1B3",
  country: "CA",
  notes: "Key under the mat. Two cats.",
  createdAt: "2026-10-01T14:05:00.000Z",
  updatedAt: "2026-10-01T14:05:00.000Z",
};

export const aliceHouse: Property = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d21",
  clientId: alice.id,
  addressLine1: "12 Example Rd",
  addressLine2: null,
  city: "Buffalo",
  province: "NY",
  postalCode: "14201",
  country: "US",
  notes: null,
  createdAt: "2026-10-03T09:00:00.000Z",
  updatedAt: "2026-10-03T09:00:00.000Z",
};

export const aliceProperties: Property[] = [aliceUnit, aliceHouse];

// Bob's only property.
export const bobCottage: Property = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d22",
  clientId: bob.id,
  addressLine1: "78 Invented St",
  addressLine2: null,
  city: "Toronto",
  province: "ON",
  postalCode: "M5V 2T6",
  country: "CA",
  notes: null,
  createdAt: "2026-10-02T15:35:00.000Z",
  updatedAt: "2026-10-02T15:35:00.000Z",
};

export const carla: Helper = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d40",
  name: "Carla Invented",
  phone: "416-555-0140",
  hourlyRateCents: 2250,
  active: true,
  createdAt: "2026-10-05T13:00:00.000Z",
  updatedAt: "2026-10-05T13:00:00.000Z",
};

// Left the business: listed, but no longer assignable.
export const dan: Helper = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d41",
  name: "Dan Former",
  phone: null,
  hourlyRateCents: null,
  active: false,
  createdAt: "2026-10-05T13:05:00.000Z",
  updatedAt: "2026-11-03T18:00:00.000Z",
};

export const helpers: Helper[] = [carla, dan];

// What the business offers, in the owner's order: the usual one first.
export const regularCleaning: Service = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d80",
  name: "Regular cleaning",
  active: true,
  createdAt: "2026-10-01T13:00:00.000Z",
  updatedAt: "2026-10-01T13:00:00.000Z",
};

export const deepCleaning: Service = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d81",
  name: "Deep cleaning",
  active: true,
  createdAt: "2026-10-01T13:00:00.000Z",
  updatedAt: "2026-10-01T13:00:00.000Z",
};

// No longer offered: listed, but no other job is given it.
export const moveInCleaning: Service = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d82",
  name: "Move-in cleaning",
  active: false,
  createdAt: "2026-10-01T13:00:00.000Z",
  updatedAt: "2026-11-03T18:00:00.000Z",
};

export const moveOutCleaning: Service = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d83",
  name: "Move-out cleaning",
  active: true,
  createdAt: "2026-10-01T13:00:00.000Z",
  updatedAt: "2026-10-01T13:00:00.000Z",
};

export const services: Service[] = [
  regularCleaning,
  deepCleaning,
  moveInCleaning,
  moveOutCleaning,
];

// A service as the job or the series that is of it carries it.
export function serviceOf(service: Service): Job["service"] {
  return { id: service.id, name: service.name };
}

// A helper as a test puts them on a job: at their usual rate, or at one the
// job has for them.
type Member = Helper | { helper: Helper; hourlyRateCents: number };

// A job, or a series, done by these helpers, with the owner unless said
// otherwise, as the API would answer it: how many people that is, how long
// they are at the house and what each helper is paid for it.
export function doneBy<
  Visit extends Pick<
    Job,
    "durationMinutes" | "helpers" | "ownerWorks" | "people" | "onSiteMinutes"
  >,
>(visit: Visit, members: Member[], { ownerWorks = true } = {}): Visit {
  const people = Math.max(members.length + (ownerWorks ? 1 : 0), 1);
  const onSiteMinutes = Math.max(Math.round(visit.durationMinutes / people), 1);
  return {
    ...visit,
    ownerWorks,
    people,
    onSiteMinutes,
    helpers: members.map((member) => {
      const { helper, hourlyRateCents } =
        "helper" in member ? member : { helper: member, hourlyRateCents: null };
      const rateCents = hourlyRateCents ?? helper.hourlyRateCents;
      return {
        helper: {
          id: helper.id,
          name: helper.name,
          hourlyRateCents: helper.hourlyRateCents,
        },
        hourlyRateCents,
        payCents:
          rateCents === null
            ? null
            : Math.round((rateCents * onSiteMinutes) / 60),
      };
    }),
  };
}

// Tuesday morning at Alice's unit: charged by the hour, done by the owner
// alone, not invoiced.
export const aliceVisit: Job = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d30",
  scheduledDate: "2026-11-17",
  startTime: "09:00:00",
  durationMinutes: 180,
  service: serviceOf(regularCleaning),
  status: "scheduled",
  hourlyRateCents: 4500,
  fixedPriceCents: null,
  priceCents: 13500,
  notes: null,
  property: {
    id: aliceUnit.id,
    addressLine1: aliceUnit.addressLine1,
    addressLine2: aliceUnit.addressLine2,
    city: aliceUnit.city,
    province: aliceUnit.province,
    postalCode: aliceUnit.postalCode,
    country: aliceUnit.country,
    notes: aliceUnit.notes,
  },
  client: { id: alice.id, name: alice.name },
  helpers: [],
  ownerWorks: true,
  people: 1,
  onSiteMinutes: 180,
  recurringSeriesId: null,
  invoice: null,
  createdAt: "2026-11-01T14:00:00.000Z",
  updatedAt: "2026-11-01T14:00:00.000Z",
};

// The same afternoon at Bob's: an agreed price, the owner and a helper at
// her usual rate, so half of the hours at the house, already invoiced.
export const bobVisit: Job = doneBy(
  {
    id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d31",
    scheduledDate: "2026-11-17",
    startTime: "13:30:00",
    durationMinutes: 150,
    service: serviceOf(moveOutCleaning),
    status: "completed",
    hourlyRateCents: 5000,
    fixedPriceCents: 20000,
    priceCents: 20000,
    notes: "Bring the long ladder.",
    property: {
      id: bobCottage.id,
      addressLine1: bobCottage.addressLine1,
      addressLine2: bobCottage.addressLine2,
      city: bobCottage.city,
      province: bobCottage.province,
      postalCode: bobCottage.postalCode,
      country: bobCottage.country,
      notes: bobCottage.notes,
    },
    client: { id: bob.id, name: bob.name },
    helpers: [],
    ownerWorks: true,
    people: 1,
    onSiteMinutes: 150,
    recurringSeriesId: null,
    // Half of it came in by e-transfer: what `bobInvoice` below says.
    invoice: {
      id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d50",
      number: 12,
      paidCents: 11300,
      amountDueCents: 11300,
      paid: false,
      paymentMethods: ["e_transfer"],
    },
    createdAt: "2026-11-02T16:00:00.000Z",
    updatedAt: "2026-11-17T21:10:00.000Z",
  },
  [carla],
);

// Alice's unit every other Tuesday, the owner with Carla at her usual rate,
// still going on.
export const aliceBiweekly: RecurringSeries = doneBy(
  {
    id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d60",
    everyWeeks: 2,
    dayOfMonth: null,
    startDate: "2026-11-03",
    endDate: null,
    startTime: "09:00:00",
    durationMinutes: 180,
    service: serviceOf(regularCleaning),
    hourlyRateCents: 4500,
    fixedPriceCents: null,
    notes: null,
    property: aliceVisit.property,
    client: aliceVisit.client,
    helpers: [],
    ownerWorks: true,
    people: 1,
    onSiteMinutes: 180,
    createdAt: "2026-11-01T14:00:00.000Z",
    updatedAt: "2026-11-01T14:00:00.000Z",
  },
  [carla],
);

// Bob's cottage on the 14th of every month, at an agreed price, done by the
// owner alone. It ended in October.
export const bobMonthly: RecurringSeries = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d61",
  everyWeeks: null,
  dayOfMonth: 14,
  startDate: "2026-05-14",
  endDate: "2026-10-14",
  startTime: "13:30:00",
  durationMinutes: 150,
  service: serviceOf(deepCleaning),
  hourlyRateCents: 5000,
  fixedPriceCents: 20000,
  notes: "Bring the long ladder.",
  property: bobVisit.property,
  client: bobVisit.client,
  helpers: [],
  ownerWorks: true,
  people: 1,
  onSiteMinutes: 150,
  createdAt: "2026-05-10T15:00:00.000Z",
  updatedAt: "2026-10-01T15:00:00.000Z",
};

export const series: RecurringSeries[] = [aliceBiweekly, bobMonthly];

// The invoice of Bob's visit: the agreed price with 13% HST, half of it
// paid by e-transfer. It prints its own copy of Bob and of the business.
export const bobInvoice: Invoice = {
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d50",
  number: 12,
  issueDate: "2026-11-17",
  dueDate: null,
  item: "Move-out cleaning",
  description: null,
  serviceDate: "2026-11-17",
  durationMinutes: 150,
  hourlyRateCents: 5000,
  fixedPriceCents: 20000,
  subtotalCents: 20000,
  fixedDiscountCents: null,
  discountBasisPoints: null,
  discountCents: 0,
  discountDescription: null,
  taxName: "HST",
  taxRateBasisPoints: 1300,
  taxRegistrationNumber: "123456789 RT0001",
  taxCents: 2600,
  totalCents: 22600,
  paidCents: 11300,
  amountDueCents: 11300,
  paid: false,
  locked: false,
  payments: [
    {
      id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d70",
      paidOn: "2026-11-18",
      method: "e_transfer",
      amountCents: 11300,
      notes: "First half.",
    },
  ],
  notes: "Thank you for your business.",
  billTo: {
    name: bob.name,
    email: null,
    phone: null,
    addressLine1: bobCottage.addressLine1,
    addressLine2: bobCottage.addressLine2,
    city: bobCottage.city,
    province: bobCottage.province,
    postalCode: bobCottage.postalCode,
    country: bobCottage.country,
  },
  issuer: {
    name: "Example Cleaning",
    addressLine1: "1 Invented Way",
    addressLine2: null,
    city: "Toronto",
    province: "ON",
    postalCode: "M5V 0A1",
    country: "CA",
    phone: "416-555-0100",
    email: "hello@example.com",
    website: null,
    paymentInstructions: "E-transfer to pay@example.com.",
  },
  job: {
    id: bobVisit.id,
    scheduledDate: bobVisit.scheduledDate,
    status: bobVisit.status,
  },
  clientId: bob.id,
  propertyId: bobCottage.id,
  createdAt: "2026-11-17T21:10:00.000Z",
  updatedAt: "2026-11-18T15:00:00.000Z",
};

// What the job of an invoice says of it, as the API would: its amounts, and
// the methods of its payments, each once, in alphabetical order.
export function summaryOf(invoice: Invoice): InvoiceSummary {
  return {
    id: invoice.id,
    number: invoice.number,
    paidCents: invoice.paidCents,
    amountDueCents: invoice.amountDueCents,
    paid: invoice.paid,
    paymentMethods: [
      ...new Set(invoice.payments.map((payment) => payment.method)),
    ].sort(),
  };
}

// The invoice Alice's visit gets when one is generated with 10% off for a
// referral: three hours by the hour, due two weeks later, nothing paid yet.
export const aliceInvoice: Invoice = {
  ...bobInvoice,
  id: "0199c4b0-7d2e-7a10-8c3e-3f1c9a2b4d51",
  number: 13,
  dueDate: "2026-12-01",
  item: "Regular cleaning",
  durationMinutes: 180,
  hourlyRateCents: 4500,
  fixedPriceCents: null,
  subtotalCents: 13500,
  discountBasisPoints: 1000,
  discountCents: 1350,
  discountDescription: "Referral",
  taxCents: 1580,
  totalCents: 13730,
  paidCents: 0,
  amountDueCents: 13730,
  payments: [],
  notes: "Thank you!",
  billTo: {
    name: alice.name,
    email: alice.email,
    phone: alice.phone,
    addressLine1: aliceUnit.addressLine1,
    addressLine2: aliceUnit.addressLine2,
    city: aliceUnit.city,
    province: aliceUnit.province,
    postalCode: aliceUnit.postalCode,
    country: aliceUnit.country,
  },
  job: {
    id: aliceVisit.id,
    scheduledDate: aliceVisit.scheduledDate,
    status: aliceVisit.status,
  },
  clientId: alice.id,
  propertyId: aliceUnit.id,
  createdAt: "2026-11-18T02:00:00.000Z",
  updatedAt: "2026-11-18T02:00:00.000Z",
};

// The answer of GET /revenue for a year where nothing happened but what is
// given, by month ("2026-11").
export function revenueOf(
  year: number,
  months: Record<string, Partial<Omit<MonthRevenue, "month">>> = {},
): Revenue {
  return {
    year,
    months: Array.from({ length: 12 }, (_, index) => {
      const month = `${String(year)}-${String(index + 1).padStart(2, "0")}`;
      return {
        month,
        invoicedCents: 0,
        paidCents: 0,
        outstandingCents: 0,
        uninvoicedCents: 0,
        receivedCents: 0,
        ...months[month],
      };
    }),
  };
}

// October was invoiced $180.00 and paid in full, half of it only in
// November. November is the two invoices above, with half of Bob's paid.
// December has a completed job waiting for its invoice.
export const revenue2026: Revenue = revenueOf(2026, {
  "2026-10": { invoicedCents: 18000, paidCents: 18000, receivedCents: 9000 },
  "2026-11": {
    invoicedCents: 36330,
    paidCents: 11300,
    outstandingCents: 25030,
    receivedCents: 20300,
  },
  "2026-12": { uninvoicedCents: 13500 },
});
