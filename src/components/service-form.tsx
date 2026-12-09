import { useState, type FormEvent } from "react";
import { Link } from "react-router";

import { describeOutsideFields, issuesFor } from "@/api/client.ts";
import type { Service, ServiceInput } from "@/api/services.ts";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

const fields = ["name", "active"] as const;

// The fields of a service, for adding one (`service` absent) and for
// editing one. Only an existing service has a status to change: a new one
// is active. Its place in the list is not a field: it is changed on the
// list. Like the other forms, the page owns the request and passes what the
// last attempt failed with.
export default function ServiceForm({
  service,
  submitLabel,
  cancelTo,
  pending,
  error,
  onSubmit,
}: {
  service?: Service;
  submitLabel: string;
  cancelTo: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (input: ServiceInput) => void;
}) {
  const [name, setName] = useState(service?.name ?? "");
  const [active, setActive] = useState(service?.active ?? true);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ name, active });
  }

  const nameIssues = issuesFor(error, "name");
  const activeIssues = issuesFor(error, "active");
  const formMessage =
    error === null ? null : describeOutsideFields(error, fields);

  return (
    <form onSubmit={handleSubmit} className="max-w-md">
      <FieldGroup>
        <Field data-invalid={nameIssues.length > 0}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            autoComplete="off"
            required
            maxLength={200}
            aria-invalid={nameIssues.length > 0}
            aria-describedby="name-description"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <FieldDescription id="name-description">
            As an invoice prints it, such as "Regular cleaning".
          </FieldDescription>
          <FieldError errors={nameIssues} />
        </Field>
        {service !== undefined && (
          <Field data-invalid={activeIssues.length > 0}>
            <FieldLabel htmlFor="active">Status</FieldLabel>
            <NativeSelect
              id="active"
              className="w-full"
              aria-invalid={activeIssues.length > 0}
              aria-describedby="active-description"
              value={active ? "active" : "inactive"}
              onChange={(event) => setActive(event.target.value === "active")}
            >
              <NativeSelectOption value="active">Active</NativeSelectOption>
              <NativeSelectOption value="inactive">Inactive</NativeSelectOption>
            </NativeSelect>
            <FieldDescription id="active-description">
              An inactive service stays on the jobs and the series that are of
              it and is no longer offered for others.
            </FieldDescription>
            <FieldError errors={activeIssues} />
          </Field>
        )}
        {formMessage !== null && <FieldError>{formMessage}</FieldError>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {submitLabel}
          </Button>
          <Link to={cancelTo} className={buttonVariants({ variant: "ghost" })}>
            Cancel
          </Link>
        </div>
      </FieldGroup>
    </form>
  );
}
