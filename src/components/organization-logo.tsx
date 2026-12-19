import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useState, type ChangeEvent } from "react";

import { ApiError, describeFailure } from "@/api/client.ts";
import {
  deleteLogo,
  logoTypes,
  logoUrl,
  organizationKeys,
  uploadLogo,
  type OrganizationSettings,
} from "@/api/organization.ts";
import AskTwice from "@/components/ask-twice.tsx";
import { buttonVariants } from "@/components/ui/button";

// The logo of the organization, on the page of its settings, where it is
// uploaded, replaced and removed. It is no field of the settings form: the
// image is sent on its own, as soon as it is picked, and this part of the
// page owns those requests. Removing asks twice.
export default function OrganizationLogo({
  settings,
}: {
  settings: OrganizationSettings;
}) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);

  const upload = useMutation({
    mutationFn: uploadLogo,
    // The answer is the settings as they are now, with a logo.
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationKeys.settings(), updated);
    },
  });
  const remove = useMutation({
    mutationFn: deleteLogo,
    // The API answers with nothing, so the settings are asked for again,
    // and the question stays until the page shows the answer.
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: organizationKeys.settings(),
      });
      setAsking(false);
    },
  });

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Emptied, so that picking the same file again is a change too.
    event.target.value = "";
    if (file !== undefined) {
      remove.reset();
      upload.mutate(file);
    }
  }

  const failure = upload.error ?? remove.error;

  return (
    <section className="mt-8 border-t pt-4">
      <h2 className="font-heading text-base font-medium">Logo</h2>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">
        Printed at the top of an invoice: a PNG or JPEG image of at most 1 MB.
        It is the one thing an invoice keeps no copy of, so the invoices already
        generated print the new one too.
      </p>
      {settings.hasLogo ? (
        <img
          src={logoUrl(settings)}
          alt={`Logo of ${settings.name}`}
          className="mt-3 max-h-24 max-w-64 rounded-md border bg-white object-contain p-2"
        />
      ) : (
        <p className="mt-3 text-sm">No logo yet.</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {/* The field that picks the file is inside its label, which looks
            like the other buttons of the page: the browser's own cannot be
            given a name. */}
        <label
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "mt-3 cursor-pointer focus-within:ring-3 focus-within:ring-ring/50",
            upload.isPending && "pointer-events-none opacity-50",
          )}
        >
          {uploadLabel(settings.hasLogo, upload.isPending)}
          <input
            type="file"
            className="sr-only"
            accept={logoTypes.join(",")}
            disabled={upload.isPending}
            onChange={handlePick}
          />
        </label>
        {settings.hasLogo && (
          <AskTwice
            label="Remove logo"
            question="Remove the logo from every invoice?"
            confirmLabel="Yes, remove"
            cancelLabel="Keep it"
            destructive
            asking={asking}
            pending={remove.isPending}
            onAsk={() => {
              upload.reset();
              remove.reset();
              setAsking(true);
            }}
            onConfirm={() => remove.mutate()}
            onCancel={() => {
              setAsking(false);
              remove.reset();
            }}
          />
        )}
      </div>
      {failure !== null && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {describeLogoFailure(failure)}
        </p>
      )}
    </section>
  );
}

function uploadLabel(hasLogo: boolean, pending: boolean): string {
  if (pending) {
    return "Uploading…";
  }
  return hasLogo ? "Replace logo" : "Upload logo";
}

// Why the API did not take the image. It says so in terms of the request
// ("Request body is too large"), which mean nothing on this page: the two
// answers about the file itself are said in terms of the file.
function describeLogoFailure(error: Error): string {
  if (error instanceof ApiError && error.status === 413) {
    return "The image is larger than 1 MB, the most a logo can be.";
  }
  if (error instanceof ApiError && error.status === 415) {
    return "The logo has to be a PNG or JPEG image.";
  }
  return describeFailure(error);
}
