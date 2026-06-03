import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { ReservationsDataTable } from "./data-table";
import { columns } from "./columns";

export default function ReservationsDatatable() {
  const { data: reservations, isLoading } = useQuery(
    trpc.booking.listByOrganization.queryOptions(),
  );

  return (
    <ReservationsDataTable
      columns={columns}
      data={reservations ?? []}
      isLoading={isLoading}
    />
  );
}
