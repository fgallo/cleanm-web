import type { Invoice } from "@/api/invoices.ts";
import { Badge } from "@/components/ui/badge";
import {
  paidState,
  paidStateLabels,
  type PaidState,
} from "@/lib/invoice-labels.ts";

const variants: Record<PaidState, "default" | "secondary" | "outline"> = {
  paid: "default",
  partly_paid: "secondary",
  unpaid: "outline",
};

// How much of an invoice came in, as its page, the list of a month and the
// job it bills say it.
export default function InvoicePaidBadge({
  invoice,
}: {
  invoice: Pick<Invoice, "paid" | "paidCents">;
}) {
  const state = paidState(invoice);
  return <Badge variant={variants[state]}>{paidStateLabels[state]}</Badge>;
}
