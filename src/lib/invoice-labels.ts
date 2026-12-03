import type { Invoice } from "@/api/invoices.ts";
import type { ServiceType } from "@/api/jobs.ts";
import type { PaymentMethod } from "@/api/payments.ts";
import { formatList, formatPercent } from "@/lib/format.ts";

// How the API's values read on screen. The lines of an invoice are named as
// its PDF names them (`src/invoices/pdf/template.ts` in the API), so the
// page and the document say the same.
export const paymentMethodLabels: Record<PaymentMethod, string> = {
  e_transfer: "E-transfer",
  cash: "Cash",
};

// How an invoice was paid, to read after "by": "e-transfer", or "cash and
// e-transfer" when it came in by both.
export function paymentMethodsLabel(methods: PaymentMethod[]): string {
  return formatList(
    methods.map((method) => paymentMethodLabels[method].toLowerCase()),
  );
}

// How much of an invoice came in, in a word. Paid once its payments cover
// the total (brief, design rule 3), so an invoice with nothing to pay is
// paid; the API says so, and nothing is added up here.
export type PaidState = "paid" | "partly_paid" | "unpaid";

export function paidState(
  invoice: Pick<Invoice, "paid" | "paidCents">,
): PaidState {
  if (invoice.paid) {
    return "paid";
  }
  return invoice.paidCents === 0 ? "unpaid" : "partly_paid";
}

export const paidStateLabels: Record<PaidState, string> = {
  paid: "Paid",
  partly_paid: "Partly paid",
  unpaid: "Unpaid",
};

// What an invoice is usually for: a kind of cleaning, as the client reads
// it. The API gives the same item to an invoice sent without one
// (`src/invoices/item.ts` there).
export const invoiceItems: Record<ServiceType, string> = {
  regular: "Regular cleaning",
  deep: "Deep cleaning",
  move_in: "Move-in cleaning",
  move_out: "Move-out cleaning",
};

// "Discount", or what the owner wrote, with the percentage when it is one.
export function discountLabel(
  invoice: Pick<Invoice, "discountDescription" | "discountBasisPoints">,
): string {
  const what = invoice.discountDescription ?? "Discount";
  return invoice.discountBasisPoints === null
    ? what
    : `${what} (${formatPercent(invoice.discountBasisPoints)})`;
}

// "HST (13%)".
export function taxLabel(
  invoice: Pick<Invoice, "taxName" | "taxRateBasisPoints">,
): string {
  return `${invoice.taxName ?? "Tax"} (${formatPercent(invoice.taxRateBasisPoints)})`;
}
