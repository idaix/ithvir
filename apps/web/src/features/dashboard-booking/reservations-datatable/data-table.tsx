import * as React from "react";
import {
  type ColumnFiltersState,
  type SortingState,
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarX2,
  RefreshCcwIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Frame } from "@/components/ui/frame";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

/**
 * Generic reservations data table component with sorting, filtering, and pagination.
 * Designed for production use with accessibility considerations.
 */
export function ReservationsDataTable<TData, TValue>({
  columns,
  data,
  isLoading,
  onRefresh,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: { sorting, columnFilters },
  });

  const handleFilterChange = React.useCallback(
    (value: string) => {
      table.getColumn("fullName")?.setFilterValue(value);
    },
    [table],
  );

  const rowCount = table.getRowModel().rows.length;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;

  return (
    <Frame className="w-full">
      {/* Filter Header */}
      <div className="flex items-center gap-2 p-4">
        <Search className="h-4 w-4 text-muted-foreground shrink-0" />
        <Input
          placeholder="Filter by guest name..."
          value={
            (table.getColumn("fullName")?.getFilterValue() as string) ?? ""
          }
          onChange={(e) => handleFilterChange(e.target.value)}
          className="max-w-sm"
          aria-label="Filter reservations by guest name"
        />
        {filteredCount !== rowCount && (
          <span className="text-xs text-muted-foreground">
            {filteredCount} of {rowCount}
          </span>
        )}
      </div>

      {/* Data Table */}
      <Table variant="card">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {isLoading ? (
            /* Loading Skeleton Rows */
            Array.from({ length: Math.min(5, pageSize) }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                {columns.map((_, j) => (
                  <TableCell key={`skeleton-cell-${j}`}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows.length > 0 ? (
            /* Data Rows */
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && "selected"}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            /* Empty State */
            <TableRow>
              <TableCell colSpan={columns.length} className="h-64 text-center">
                <Empty className="bg-transparent p-0">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CalendarX2 className="size-6 text-muted-foreground" />
                    </EmptyMedia>
                    <EmptyTitle>No reservations found</EmptyTitle>
                    <EmptyDescription className="max-w-xs text-pretty">
                      {columnFilters.length > 0
                        ? "Try adjusting your filters to find what you're looking for."
                        : "There are currently no reservations available in the system."}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (columnFilters.length > 0) {
                          table.resetColumnFilters();
                        } else {
                          onRefresh?.();
                        }
                      }}
                    >
                      <RefreshCcwIcon data-icon="inline-start" />
                      {columnFilters.length > 0 ? "Reset filters" : "Refresh"}
                    </Button>
                  </EmptyContent>
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between p-4">
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">
            {table.getRowModel().rows.length > 0 ? (
              <>
                Showing{" "}
                <span className="font-medium">{pageIndex * pageSize + 1}</span>
                {" to "}
                <span className="font-medium">
                  {Math.min((pageIndex + 1) * pageSize, filteredCount)}
                </span>
                {" of "}
                <span className="font-medium">{filteredCount}</span>
                {" reservations"}
              </>
            ) : (
              "No data"
            )}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline ml-1">Previous</span>
          </Button>

          <span className="text-xs text-muted-foreground px-2">
            Page <span className="font-medium">{pageIndex + 1}</span> of{" "}
            <span className="font-medium">{table.getPageCount() || 1}</span>
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <span className="hidden sm:inline mr-1">Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Frame>
  );
}
