import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  organizationQueryOptions,
  type OrganizationSettings,
} from "@/api/organization.ts";
import OrganizationLogo from "@/components/organization-logo.tsx";
import RequestFailed from "@/components/request-failed.tsx";
import { buttonVariants } from "@/components/ui/button";
import { taxLabel } from "@/lib/invoice-labels.ts";
import { timeZoneLabel } from "@/lib/organization-draft.ts";

export default function SettingsPage() {
  const settings = useQuery(organizationQueryOptions);

  return (
    <div className="max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl font-semibold">Settings</h1>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            What an invoice copies of the business when it is generated. One
            generated before keeps what it copied.
          </p>
        </div>
        {settings.isSuccess && (
          <Link
            to="/settings/edit"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Edit
          </Link>
        )}
      </div>
      <div className="mt-6">
        {settings.isPending && (
          <p className="text-muted-foreground">Loading…</p>
        )}
        {settings.isError && (
          <RequestFailed
            error={settings.error}
            onRetry={() => void settings.refetch()}
          />
        )}
        {settings.isSuccess && <SettingsView settings={settings.data} />}
      </div>
    </div>
  );
}

// The settings as they stand, the business first, line by line as the
// API's PDF prints who issues an invoice: what is not set is not printed,
// and is not listed here either.
function SettingsView({ settings }: { settings: OrganizationSettings }) {
  const cityLine = cityLineOf(settings);
  const taxed = settings.taxRateBasisPoints !== 0;

  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-4 text-sm">
        <Detail label="Business">
          <address className="not-italic">
            <div className="font-medium">{settings.name}</div>
            {settings.addressLine1 !== null && (
              <div>{settings.addressLine1}</div>
            )}
            {settings.addressLine2 !== null && (
              <div>{settings.addressLine2}</div>
            )}
            {cityLine !== "" && <div>{cityLine}</div>}
            {settings.phone !== null && <div>{settings.phone}</div>}
            {settings.email !== null && <div>{settings.email}</div>}
            {settings.website !== null && <div>{settings.website}</div>}
          </address>
        </Detail>
        <Detail label="Tax">
          {taxed ? taxLabel(settings) : "No tax is charged"}
          {settings.taxRegistrationNumber !== null && (
            <div className="text-muted-foreground">
              {settings.taxName ?? "Tax"} No. {settings.taxRegistrationNumber}
            </div>
          )}
        </Detail>
        <Detail label="Payment instructions">
          {settings.paymentInstructions === null ? (
            <span className="text-muted-foreground">None</span>
          ) : (
            <span className="whitespace-pre-line">
              {settings.paymentInstructions}
            </span>
          )}
        </Detail>
        <Detail label="Next invoice number">
          #{settings.nextInvoiceNumber}
        </Detail>
        <Detail label="Time zone">{timeZoneLabel(settings.timezone)}</Detail>
      </dl>
      <OrganizationLogo settings={settings} />
    </>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

// "Toronto, ON M4B 1B3" from the parts that are set, as the API's PDF puts
// them together. Any of them may be missing for a business, unlike for a
// property, and the country is not printed.
function cityLineOf({
  city,
  province,
  postalCode,
}: Pick<OrganizationSettings, "city" | "province" | "postalCode">): string {
  const place = [city, province].filter((part) => part !== null).join(", ");
  return [place, postalCode]
    .filter((part) => part !== null && part !== "")
    .join(" ");
}
