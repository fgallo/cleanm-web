import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";

import { sessionQueryOptions } from "@/api/auth.ts";
import {
  organizationKeys,
  organizationQueryOptions,
  updateOrganization,
  type OrganizationInput,
  type OrganizationSettings,
} from "@/api/organization.ts";
import OrganizationForm from "@/components/organization-form.tsx";
import RequestFailed from "@/components/request-failed.tsx";

export default function SettingsEditPage() {
  const settings = useQuery(organizationQueryOptions);

  return (
    <>
      <h1 className="mb-4 font-heading text-xl font-semibold">Edit settings</h1>
      {settings.isPending && <p className="text-muted-foreground">Loading…</p>}
      {settings.isError && (
        <RequestFailed
          error={settings.error}
          onRetry={() => void settings.refetch()}
        />
      )}
      {/* Mounted once the settings are known: the form copies them into its
          state, and a background refetch must not overwrite what is typed. */}
      {settings.isSuccess && <EditForm settings={settings.data} />}
    </>
  );
}

function EditForm({ settings }: { settings: OrganizationSettings }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // What the form started from, which is what its fields are compared
  // with: a setting that was not touched is not sent, even when the
  // settings were asked for again meanwhile and came back different.
  const [started] = useState(settings);

  const update = useMutation({
    mutationFn: (input: OrganizationInput) =>
      updateOrganization(started, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationKeys.settings(), updated);
      // The session carries the name and the time zone of the organization:
      // the header shows the one, and every "today" is counted in the other.
      queryClient.setQueryData(sessionQueryOptions.queryKey, (session) =>
        session === null || session === undefined
          ? session
          : {
              ...session,
              organization: {
                ...session.organization,
                name: updated.name,
                timezone: updated.timezone,
              },
            },
      );
      void navigate("/settings");
    },
  });

  return (
    <>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        A change reaches the invoices generated from now on. One generated
        before keeps what it copied, until its details are refreshed on its
        page.
      </p>
      <OrganizationForm
        settings={started}
        cancelTo="/settings"
        pending={update.isPending}
        error={update.error}
        onSubmit={update.mutate}
      />
    </>
  );
}
