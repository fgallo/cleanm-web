import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";

import { isNotFound } from "@/api/client.ts";
import { jobKeys } from "@/api/jobs.ts";
import { seriesKeys } from "@/api/recurring-series.ts";
import {
  serviceKeys,
  serviceQueryOptions,
  updateService,
  type Service,
  type ServiceInput,
} from "@/api/services.ts";
import RequestFailed from "@/components/request-failed.tsx";
import ServiceForm from "@/components/service-form.tsx";

export default function ServiceEditPage() {
  const { serviceId } = useParams();
  if (serviceId === undefined) {
    throw new Error(
      "ServiceEditPage is rendered without a :serviceId parameter",
    );
  }
  return <ServiceEdit serviceId={serviceId} />;
}

function ServiceEdit({ serviceId }: { serviceId: string }) {
  const service = useQuery(serviceQueryOptions(serviceId));

  return (
    <>
      <h1 className="mb-4 font-heading text-xl font-semibold">Edit service</h1>
      {service.isPending && <p className="text-muted-foreground">Loading…</p>}
      {service.isError &&
        (isNotFound(service.error) ? (
          <>
            <p role="alert">Service not found.</p>
            <p className="mt-4 text-sm">
              <Link
                to="/services"
                className="text-muted-foreground hover:text-foreground"
              >
                Back to services
              </Link>
            </p>
          </>
        ) : (
          <RequestFailed
            error={service.error}
            onRetry={() => void service.refetch()}
          />
        ))}
      {/* Mounted once the service is known: the form copies it into its
          state, and a background refetch must not overwrite what is typed. */}
      {service.isSuccess && <EditForm service={service.data} />}
    </>
  );
}

function EditForm({ service }: { service: Service }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: (input: ServiceInput) => updateService(service.id, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(serviceKeys.detail(updated.id), updated);
      // Jobs and series carry the name of their service, so what is cached
      // of them is stale as well. A job fetched on its own is dropped: the
      // form of its invoice starts from that name.
      queryClient.removeQueries({ queryKey: jobKeys.details() });
      void queryClient.invalidateQueries({ queryKey: jobKeys.ranges() });
      void queryClient.invalidateQueries({ queryKey: seriesKeys.all });
      await queryClient.invalidateQueries({ queryKey: serviceKeys.list() });
      void navigate("/services");
    },
  });

  return (
    <>
      <p className="mb-4 max-w-md text-sm text-muted-foreground">
        A new name shows on every job and series of this service, those of the
        past as well. An invoice keeps the item it was generated with.
      </p>
      <ServiceForm
        service={service}
        submitLabel="Save changes"
        cancelTo="/services"
        pending={update.isPending}
        error={update.error}
        onSubmit={update.mutate}
      />
    </>
  );
}
