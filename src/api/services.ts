import { queryOptions } from "@tanstack/react-query";

import { get, patch, post, put } from "./client.ts";

// The shape GET /services returns: what the business offers, such as
// "Regular cleaning". A job and a series are of one, and an invoice prints
// its name unless another item is picked. One no longer offered stays in
// the list with `active: false`: the jobs that are of it keep it, but the
// API refuses to give it to another.
export type Service = {
  id: string;
  // As it prints, on an invoice too.
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

// What the service form holds.
export type ServiceInput = {
  name: string;
  active: boolean;
};

export const serviceKeys = {
  all: ["services"] as const,
  list: () => [...serviceKeys.all, "list"] as const,
  detail: (id: string) => [...serviceKeys.all, "detail", id] as const,
};

// Every service of the organization, in the owner's order
// (`orderServices`), which is the order they are offered in.
export const serviceListQueryOptions = queryOptions({
  queryKey: serviceKeys.list(),
  queryFn: () => get<Service[]>("/services"),
});

export function serviceQueryOptions(id: string) {
  return queryOptions({
    queryKey: serviceKeys.detail(id),
    queryFn: () => get<Service>(`/services/${id}`),
  });
}

// A new service is always active and goes to the end of the list: POST
// /services takes its name alone.
export function createService({ name }: ServiceInput): Promise<Service> {
  return post<Service>("/services", { name });
}

export function updateService(
  id: string,
  input: ServiceInput,
): Promise<Service> {
  return patch<Service>(`/services/${id}`, input);
}

// Puts the services in the order of `serviceIds`, which has to be every
// service of the organization, each once: the API moves all of them or
// none, and answers the list as it is then.
export function orderServices(serviceIds: string[]): Promise<Service[]> {
  return put<Service[]>("/services/order", { serviceIds });
}
