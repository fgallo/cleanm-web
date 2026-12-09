import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Link } from "react-router";

import { describeFailure } from "@/api/client.ts";
import {
  orderServices,
  serviceKeys,
  serviceListQueryOptions,
  type Service,
} from "@/api/services.ts";
import RequestFailed from "@/components/request-failed.tsx";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// What the business offers, in the owner's order: the order a job, a series
// and an invoice list them in. One no longer offered stays listed as
// inactive: the jobs that are of it still name it.
export default function ServicesPage() {
  const services = useQuery(serviceListQueryOptions);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="font-heading text-xl font-semibold">Services</h1>
        <Link to="/services/new" className={buttonVariants()}>
          New service
        </Link>
      </div>
      {services.isPending && <p className="text-muted-foreground">Loading…</p>}
      {services.isError && (
        <RequestFailed
          error={services.error}
          onRetry={() => void services.refetch()}
        />
      )}
      {services.isSuccess &&
        (services.data.length === 0 ? (
          <p className="text-muted-foreground">No services yet.</p>
        ) : (
          <ServiceList services={services.data} />
        ))}
    </>
  );
}

function ServiceList({ services }: { services: Service[] }) {
  const queryClient = useQueryClient();

  const order = useMutation({
    mutationFn: orderServices,
    // The answer is the list as it is now.
    onSuccess: (ordered) => {
      queryClient.setQueryData(serviceKeys.list(), ordered);
    },
    // The API moves every service or none, and refuses an order that is
    // not of all of them: the list on screen was no longer the one it has,
    // so it is asked for again.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: serviceKeys.list() });
    },
  });

  // The order is sent whole, with one service taken to another place.
  function move(from: number, to: number) {
    const ids = services.map((service) => service.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    order.mutate(ids);
  }

  return (
    <>
      <p className="mb-4 max-w-prose text-sm text-muted-foreground">
        In the order they are offered in. A new job starts as the first one that
        is active.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service, index) => (
            <TableRow key={service.id}>
              <TableCell
                className={cn(
                  "font-medium",
                  !service.active && "text-muted-foreground",
                )}
              >
                {service.name}
              </TableCell>
              <TableCell>
                <Badge variant={service.active ? "secondary" : "outline"}>
                  {service.active ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${service.name} up`}
                    disabled={index === 0 || order.isPending}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${service.name} down`}
                    disabled={index === services.length - 1 || order.isPending}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Link
                    to={`/services/${service.id}/edit`}
                    aria-label={`Edit ${service.name}`}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                    )}
                  >
                    Edit
                  </Link>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {order.isError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {describeFailure(order.error)}
        </p>
      )}
    </>
  );
}
