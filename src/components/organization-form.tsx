import { useState, type ComponentProps, type FormEvent } from "react";
import { Link } from "react-router";

import { describeOutsideFields, issuesFor, type Issue } from "@/api/client.ts";
import type {
  OrganizationInput,
  OrganizationSettings,
} from "@/api/organization.ts";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  fromDraft,
  organizationFieldNames,
  timeZoneLabel,
  timeZones,
  toDraft,
  type OrganizationDraft,
} from "@/lib/organization-draft.ts";

// The settings of the organization: the business as an invoice prints it,
// the tax it charges, the number its next invoice gets and the time zone
// its days are counted in. Only the name, the country, the tax rate, that
// number and the time zone have to be there; the API clears what is left
// blank. Like the other forms, the page owns the request and passes what
// the last attempt failed with.
export default function OrganizationForm({
  settings,
  cancelTo,
  pending,
  error,
  onSubmit,
}: {
  // What the form starts from; what is typed afterwards is its own.
  settings: OrganizationSettings;
  cancelTo: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (input: OrganizationInput) => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(settings));

  function set<Key extends keyof OrganizationDraft>(
    key: Key,
    value: OrganizationDraft[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(fromDraft(draft));
  }

  // What a line of the form needs of the draft: its value, how it changes
  // and what the API said about it.
  function text(key: keyof OrganizationDraft) {
    return {
      id: key,
      value: draft[key],
      issues: issuesFor(error, issueName(key)),
      onChange: (value: string) => set(key, value),
    };
  }

  const timezoneIssues = issuesFor(error, "timezone");
  const instructionsIssues = issuesFor(error, "paymentInstructions");
  const formMessage =
    error === null
      ? null
      : describeOutsideFields(error, organizationFieldNames);
  // The API keeps the next number above every number it ever gave.
  const { lastInvoiceNumber } = settings;

  return (
    <form onSubmit={handleSubmit} className="max-w-md">
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Business</FieldLegend>
          <TextField {...text("name")} label="Name" required maxLength={200} />
          <TextField
            {...text("phone")}
            label="Phone"
            type="tel"
            maxLength={50}
          />
          <TextField
            {...text("email")}
            label="Email"
            type="email"
            maxLength={320}
          />
          <TextField
            {...text("website")}
            label="Website"
            maxLength={200}
            description='Printed as it is written, such as "www.example.com".'
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend>Address</FieldLegend>
          <TextField
            {...text("addressLine1")}
            label="Street address"
            maxLength={200}
          />
          <TextField
            {...text("addressLine2")}
            label="Unit or suite"
            maxLength={200}
          />
          <TextField {...text("city")} label="City" maxLength={100} />
          <div className="grid grid-cols-3 gap-4">
            <TextField {...text("province")} label="Province" maxLength={100} />
            <TextField
              {...text("postalCode")}
              label="Postal code"
              maxLength={20}
            />
            <TextField
              {...text("country")}
              label="Country"
              required
              minLength={2}
              maxLength={2}
            />
          </div>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Invoices</FieldLegend>
          <TextField
            {...text("taxName")}
            label="Tax name"
            maxLength={50}
            description='As an invoice prints it, such as "HST".'
          />
          <TextField
            {...text("taxRate")}
            label="Tax rate (%)"
            type="number"
            inputMode="decimal"
            required
            min={0}
            max={100}
            step={0.01}
            description="0 when the business charges no tax."
          />
          <TextField
            {...text("taxRegistrationNumber")}
            label="Tax registration number"
            maxLength={50}
          />
          <Field data-invalid={instructionsIssues.length > 0}>
            <FieldLabel htmlFor="paymentInstructions">
              Payment instructions
            </FieldLabel>
            <Textarea
              id="paymentInstructions"
              maxLength={2000}
              aria-invalid={instructionsIssues.length > 0}
              aria-describedby="paymentInstructions-description"
              value={draft.paymentInstructions}
              onChange={(event) =>
                set("paymentInstructions", event.target.value)
              }
            />
            <FieldDescription id="paymentInstructions-description">
              How an invoice says it is paid, such as "Interac e-Transfer:
              hello@example.com".
            </FieldDescription>
            <FieldError errors={instructionsIssues} />
          </Field>
          <TextField
            {...text("nextInvoiceNumber")}
            label="Next invoice number"
            type="number"
            inputMode="numeric"
            required
            min={lastInvoiceNumber + 1}
            step={1}
            description={
              lastInvoiceNumber === 0
                ? "No invoice was issued yet. When moving from another tool, set the number that follows its last invoice."
                : `The last one issued is #${lastInvoiceNumber}, and a number is never given twice.`
            }
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend>Calendar</FieldLegend>
          <Field data-invalid={timezoneIssues.length > 0}>
            <FieldLabel htmlFor="timezone">Time zone</FieldLabel>
            <NativeSelect
              id="timezone"
              className="w-full"
              required
              aria-invalid={timezoneIssues.length > 0}
              aria-describedby="timezone-description"
              value={draft.timezone}
              onChange={(event) => set("timezone", event.target.value)}
            >
              {timeZones(settings.timezone).map((timeZone) => (
                <NativeSelectOption key={timeZone} value={timeZone}>
                  {timeZoneLabel(timeZone)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldDescription id="timezone-description">
              Where the business is: it decides what day today is.
            </FieldDescription>
            <FieldError errors={timezoneIssues} />
          </Field>
        </FieldSet>

        {formMessage !== null && <FieldError>{formMessage}</FieldError>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            Save changes
          </Button>
          <Link to={cancelTo} className={buttonVariants({ variant: "ghost" })}>
            Cancel
          </Link>
        </div>
      </FieldGroup>
    </form>
  );
}

// The name the API gives a field of the draft in its issues: the same, but
// for the tax rate, typed as a percentage and sent as basis points.
function issueName(key: keyof OrganizationDraft): string {
  return key === "taxRate" ? "taxRateBasisPoints" : key;
}

// One line of text or a number, with its label, what there is to say about
// it and what the API said about it.
function TextField({
  id,
  label,
  description,
  issues,
  onChange,
  ...input
}: {
  id: string;
  label: string;
  description?: string;
  issues: Issue[];
  onChange: (value: string) => void;
} & Omit<ComponentProps<typeof Input>, "id" | "onChange">) {
  const invalid = issues.length > 0;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        autoComplete="off"
        aria-invalid={invalid}
        aria-describedby={
          description === undefined ? undefined : `${id}-description`
        }
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
      {description !== undefined && (
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      )}
      <FieldError errors={issues} />
    </Field>
  );
}
