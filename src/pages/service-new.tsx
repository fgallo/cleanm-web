import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { createService, serviceKeys } from "@/api/services.ts";
import ServiceForm from "@/components/service-form.tsx";

export default function ServiceNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: createService,
    onSuccess: async (service) => {
      queryClient.setQueryData(serviceKeys.detail(service.id), service);
      await queryClient.invalidateQueries({ queryKey: serviceKeys.list() });
      void navigate("/services");
    },
  });

  return (
    <>
      <h1 className="mb-4 font-heading text-xl font-semibold">New service</h1>
      <ServiceForm
        submitLabel="Add service"
        cancelTo="/services"
        pending={create.isPending}
        error={create.error}
        onSubmit={create.mutate}
      />
    </>
  );
}
