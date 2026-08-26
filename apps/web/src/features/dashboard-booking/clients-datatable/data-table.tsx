import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import {
	ChevronLeft,
	ChevronRight,
	RefreshCcwIcon,
	Search,
	UserX,
} from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Frame } from "@/components/ui/frame";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

interface ClientsDataTableProps<TData, TValue> {
	columns: ColumnDef<TData, TValue>[];
	data: TData[];
	isLoading?: boolean;
	search: string;
	onSearchChange: (value: string) => void;
	onRefresh?: () => void;
}

/**
 * Generic clients data table component with sorting, server-side search, and pagination.
 * Designed for production use with accessibility considerations.
 */
export function ClientsDataTable<TData, TValue>({
	columns,
	data,
	isLoading,
	search,
	onSearchChange,
	onRefresh,
}: ClientsDataTableProps<TData, TValue>) {
	const [sorting, setSorting] = React.useState<SortingState>([]);

	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		state: { sorting },
	});

	const rowCount = table.getRowModel().rows.length;
	const pageIndex = table.getState().pagination.pageIndex;
	const pageSize = table.getState().pagination.pageSize;

	return (
		<Frame className="w-full">
			{/* Filter Header */}
			<div className="flex items-center gap-2 p-4">
				<Search className="h-4 w-4 shrink-0 text-muted-foreground" />
				<Input
					placeholder="Search by name, phone, or email..."
					value={search}
					onChange={(e) => onSearchChange(e.target.value)}
					className="max-w-sm"
					aria-label="Search clients by name, phone, or email"
				/>
				{search && rowCount > 0 && (
					<span className="text-muted-foreground text-xs">
						{rowCount} found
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
							// biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows are static placeholders
							<TableRow key={`skeleton-${i}`}>
								{columns.map((_, j) => (
									// biome-ignore lint/suspicious/noArrayIndexKey: skeleton cells are static placeholders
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
											<UserX className="size-6 text-muted-foreground" />
										</EmptyMedia>
										<EmptyTitle>No clients found</EmptyTitle>
										<EmptyDescription className="max-w-xs text-pretty">
											{search
												? "Try adjusting your search to find what you're looking for."
												: "There are currently no clients available in the system."}
										</EmptyDescription>
									</EmptyHeader>
									<EmptyContent>
										<Button
											variant="outline"
											size="sm"
											onClick={() => {
												if (search) {
													onSearchChange("");
												} else {
													onRefresh?.();
												}
											}}
										>
											<RefreshCcwIcon data-icon="inline-start" />
											{search ? "Reset search" : "Refresh"}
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
					<p className="text-muted-foreground text-xs">
						{table.getRowModel().rows.length > 0 ? (
							<>
								Showing{" "}
								<span className="font-medium">{pageIndex * pageSize + 1}</span>
								{" to "}
								<span className="font-medium">
									{Math.min((pageIndex + 1) * pageSize, rowCount)}
								</span>
								{" of "}
								<span className="font-medium">{rowCount}</span>
								{" clients"}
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
						<span className="ml-1 hidden sm:inline">Previous</span>
					</Button>

					<span className="px-2 text-muted-foreground text-xs">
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
						<span className="mr-1 hidden sm:inline">Next</span>
						<ChevronRight className="h-4 w-4" />
					</Button>
				</div>
			</div>
		</Frame>
	);
}
