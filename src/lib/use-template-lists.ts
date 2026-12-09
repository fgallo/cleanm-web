import { useQuery } from "@tanstack/react-query";

import { helperListQueryOptions, type Helper } from "@/api/helpers.ts";
import { serviceListQueryOptions, type Service } from "@/api/services.ts";

// What the fields of a job template pick from: the services a job can be
// of and the helpers who can be sent to it.
export type TemplateLists = { helpers: Helper[]; services: Service[] };

// The two lists as one thing to wait for, read like a query.
export type TemplateListsQuery =
  | { isPending: true; isError: false; isSuccess: false }
  | {
      isPending: false;
      isError: true;
      isSuccess: false;
      error: Error;
      refetch: () => void;
    }
  | { isPending: false; isError: false; isSuccess: true; data: TemplateLists };

// Asks for both lists. The form of a job or a series copies what it starts
// from when it mounts, so its page shows it once both are known; a list
// that failed is said, and asked for again, before the other is waited
// for.
export function useTemplateLists(): TemplateListsQuery {
  const helpers = useQuery(helperListQueryOptions);
  const services = useQuery(serviceListQueryOptions);

  function refetch() {
    if (helpers.isError) {
      void helpers.refetch();
    }
    if (services.isError) {
      void services.refetch();
    }
  }
  const failed = { isPending: false, isError: true, isSuccess: false } as const;

  if (helpers.isError) {
    return { ...failed, error: helpers.error, refetch };
  }
  if (services.isError) {
    return { ...failed, error: services.error, refetch };
  }
  if (helpers.isPending || services.isPending) {
    return { isPending: true, isError: false, isSuccess: false };
  }
  return {
    isPending: false,
    isError: false,
    isSuccess: true,
    data: { helpers: helpers.data, services: services.data },
  };
}
