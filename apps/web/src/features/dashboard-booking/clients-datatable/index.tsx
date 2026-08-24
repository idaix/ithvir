import React, { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { ClientsDataTable } from "./data-table";
import { useClientColumns } from "./columns";
import { ClientDetailsDialog } from "./dialogs";
import type { Client } from "./types";

export default function ClientsDataTablePage() {
  const [search, setSearch] = useState("");

  // Dialog state management
  const detailsDialog = useClientDetailsDialog();

  // Debounce search for server-side query
  const { data: clients, isLoading, refetch } = useQuery(
    trpc.booking.listClients.queryOptions({
      search: search.trim() || undefined,
    }),
  );

  // Column action callbacks
  const columnCallbacks = useMemo(
    () => ({
      onView: (client: Client) => {
        detailsDialog.openDialog(client);
      },
    }),
    [detailsDialog],
  );

  // Generate columns with callbacks
  const columns = useClientColumns(columnCallbacks);

  return (
    <>
      {/* Main Data Table */}
      <ClientsDataTable
        columns={columns}
        data={clients ?? []}
        isLoading={isLoading}
        search={search}
        onSearchChange={setSearch}
        onRefresh={() => refetch()}
      />

      {/* Client Details Dialog */}
      <ClientDetailsDialog
        client={detailsDialog.client}
        open={detailsDialog.open}
        onOpenChange={detailsDialog.setOpen}
      />
    </>
  );
}

/**
 * Hook for managing client details dialog state
 */
function useClientDetailsDialog() {
  const [client, setClient] = useClient(null);
  const [open, setOpen] = useBoolean(false);

  const openDialog = useCallback((c: Client) => {
    setClient(c);
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setClient(null);
    setOpen(false);
  }, []);

  return {
    client,
    open,
    openDialog,
    closeDialog,
    setOpen,
  };
}

/**
 * Simple state hook for client
 */
function useClient(initial: Client | null) {
  const [state, setState] = React.useState(initial);
  return [state, setState] as const;
}

/**
 * Simple boolean state hook
 */
function useBoolean(initial: boolean) {
  const [state, setState] = React.useState(initial);
  return [state, setState] as const;
}
