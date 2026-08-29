import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import { FrameFooter } from "@/components/ui/frame";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { SheetClose, SheetFooter, SheetPanel } from "@/components/ui/sheet";
import { useAppForm } from "@/features/booking/form/use-booking-form-hook";
import { formatCurrency } from "@/lib/utils";
import { trpc } from "@/utils/trpc";
import { useCreateReservationSheet } from "./use-create-reservation-sheet";

const reservationSchema = z.object({
	tripId: z.string().min(1, "Select an activity"),
	calendarId: z.string().min(1, "Select a date"),
	fullName: z.string().min(1, "Full name is required"),
	email: z.email("Invalid email address"),
	phone: z.string().min(6, "Phone number is required"),
});

type ReservationValues = z.infer<typeof reservationSchema>;

export function CreateReservationForm() {
	const sheet = useCreateReservationSheet();
	const queryClient = useQueryClient();
	const tripsQuery = useQuery(trpc.trip.getByOrganization.queryOptions());

	const [participants, setParticipants] = useState<Record<string, number>>({});
	const [addonQtys, setAddonQtys] = useState<Record<string, number>>({});

	const createMutation = useMutation(
		trpc.booking.createByAgent.mutationOptions({
			onSuccess: () => {
				toast.success("Reservation created");
				setParticipants({});
				setAddonQtys({});
				sheet.onClose();
				queryClient.invalidateQueries({
					queryKey: trpc.booking.listByOrganization.queryKey({}),
				});
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const trips = tripsQuery.data ?? [];

	const form = useAppForm({
		defaultValues: {
			tripId: "",
			calendarId: "",
			fullName: "",
			email: "",
			phone: "",
		} satisfies ReservationValues,
		validators: { onSubmit: reservationSchema },
		onSubmit: async ({ value }) => {
			const totalParticipants = Object.values(participants).reduce(
				(a, b) => a + b,
				0,
			);
			if (totalParticipants <= 0) {
				toast.error("Please select at least one participant");
				return;
			}

			createMutation.mutate({
				calendarId: value.calendarId,
				fullName: value.fullName,
				phone: value.phone,
				email: value.email,
				participants: Object.entries(participants)
					.filter(([, qty]) => qty > 0)
					.map(([priceId, quantity]) => ({ priceId, quantity })),
				addons: Object.entries(addonQtys)
					.filter(([, qty]) => qty > 0)
					.map(([addonId, quantity]) => ({ addonId, quantity })),
			});
		},
	});

	const isOpen = sheet.isOpen;
	const wasOpen = useRef(isOpen);
	useEffect(() => {
		if (isOpen && !wasOpen.current) {
			form.reset();
			setParticipants({});
			setAddonQtys({});
		}
		wasOpen.current = isOpen;
	});

	const trip = trips.find((t) => t.id === form.state.values.tripId);
	const calendar = trip?.calendars.find(
		(c) => c.id === form.state.values.calendarId,
	);

	const totalParticipants = Object.values(participants).reduce(
		(a, b) => a + b,
		0,
	);

	const totalCost = () => {
		let total = 0;
		for (const p of trip?.prices ?? []) {
			total += Number(p.price) * (participants[p.id] ?? 0);
		}
		for (const a of trip?.addons ?? []) {
			total += Number(a.price) * (addonQtys[a.id] ?? 0);
		}
		return total;
	};

	const changeCount = (
		setter: React.Dispatch<React.SetStateAction<Record<string, number>>>,
		key: string,
		delta: number,
		limit?: number,
	) => {
		setter((prev) => {
			const next = Math.max(0, (prev[key] ?? 0) + delta);
			if (limit !== undefined && next > limit) return prev;
			return { ...prev, [key]: next };
		});
	};

	const formatDate = (date: string) =>
		new Date(date).toLocaleDateString("en-GB", {
			day: "numeric",
			month: "short",
			year: "numeric",
		});

	return (
		<form
			className="contents"
			onSubmit={(e) => {
				e.preventDefault();
				form.handleSubmit();
			}}
		>
			<SheetPanel className="space-y-4">
				{/* Trip + date selection */}
				<form.AppField name="tripId">
					{(field) => (
						<>
							<Label htmlFor={field.name}>Select activity *</Label>
							<Select
								value={field.state.value}
								onValueChange={(value) => {
									field.handleChange(value ?? "");
									form.setFieldValue("calendarId", "");
									setParticipants({});
									setAddonQtys({});
								}}
								disabled={tripsQuery.isLoading}
							>
								<SelectTrigger id={field.name} className="w-full">
									<SelectValue placeholder="Select an activity" />
								</SelectTrigger>
								<SelectContent>
									{trips.length === 0 && (
										<div className="px-2 py-1.5 text-muted-foreground text-sm">
											No activities available
										</div>
									)}
									{trips.map((t) => (
										<SelectItem key={t.id} value={t.id}>
											{t.title}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</>
					)}
				</form.AppField>

				{trip && (
					<form.AppField name="calendarId">
						{(field) => (
							<div className="space-y-1.5">
								<Label htmlFor={field.name}>Select Date *</Label>
								<Select
									value={field.state.value}
									onValueChange={(value) => {
										field.handleChange(value ?? "");
										setParticipants({});
										setAddonQtys({});
									}}
								>
									<SelectTrigger id={field.name} className="w-full">
										<SelectValue placeholder="Select a date" />
									</SelectTrigger>
									<SelectContent>
										{trip.calendars.map((cal) => (
											<SelectItem key={cal.id} value={cal.id}>
												{formatDate(cal.startingDate)}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						)}
					</form.AppField>
				)}

				{/* Participants + addons */}
				{calendar && trip && (
					<CardFrame>
						<Card>
							<CardContent className="divide-y p-0">
								<div className="space-y-2 p-3">
									<h3 className="text-center text-muted-foreground text-sm">
										Tickets
									</h3>
									<div className="divide-y">
										{trip.prices.map((p) => (
											<CounterRow
												key={p.id}
												label={p.name}
												price={Number(p.price)}
												qty={participants[p.id] ?? 0}
												onInc={() =>
													changeCount(setParticipants, p.id, 1, calendar.places)
												}
												onDec={() => changeCount(setParticipants, p.id, -1)}
											/>
										))}
									</div>
								</div>
								{trip.addons.length > 0 && (
									<div className="space-y-2 p-3">
										<h3 className="text-center text-muted-foreground text-sm">
											Add ons
										</h3>
										<div className="divide-y">
											{trip.addons.map((a) => (
												<CounterRow
													key={a.id}
													label={a.label}
													price={Number(a.price)}
													qty={addonQtys[a.id] ?? 0}
													onInc={() => changeCount(setAddonQtys, a.id, 1)}
													onDec={() => changeCount(setAddonQtys, a.id, -1)}
												/>
											))}
										</div>
									</div>
								)}
							</CardContent>
						</Card>
						{totalParticipants > 0 && (
							<FrameFooter className="flex items-center justify-between p-3">
								<span className="text-sm">
									{totalParticipants} participant
									{totalParticipants !== 1 ? "s" : ""}
								</span>
								<span className="font-semibold font-serif text-green-500 italic">
									{formatCurrency({
										amount: totalCost(),
										locale: "fr-DZ",
										currency: "DZD",
									})}
								</span>
							</FrameFooter>
						)}
					</CardFrame>
				)}

				{/* Contact */}
				{calendar && trip && (
					<CardFrame>
						<CardFrameHeader className="p-3">
							<CardFrameTitle>Client Contact</CardFrameTitle>
						</CardFrameHeader>
						<Card>
							<CardContent className="space-y-4 p-3">
								<span className="block font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.32px]">
									Guest details
								</span>
								<form.AppField name="fullName">
									{(field) => (
										<field.TextField
											label="Full Name"
											placeholder="Dai Ithvir"
										/>
									)}
								</form.AppField>
								<form.AppField name="email">
									{(field) => (
										<field.TextField
											label="Email Address"
											type="email"
											placeholder="dai@ithvir.com"
										/>
									)}
								</form.AppField>
								<form.AppField name="phone">
									{(field) => <field.PhoneField label="Phone Number" />}
								</form.AppField>
							</CardContent>
						</Card>
					</CardFrame>
				)}
			</SheetPanel>

			<SheetFooter>
				<SheetClose
					onClick={sheet.onClose}
					render={
						<Button
							variant="ghost"
							size="lg"
							disabled={createMutation.isPending}
						/>
					}
				>
					Cancel
				</SheetClose>
				<Button
					variant="default"
					size="lg"
					className="sm:flex-1"
					type="submit"
					disabled={createMutation.isPending}
				>
					{createMutation.isPending ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							Creating…
						</>
					) : (
						"Create reservation"
					)}
				</Button>
			</SheetFooter>
		</form>
	);
}

export default CreateReservationForm;

function CounterRow({
	label,
	price,
	qty,
	onInc,
	onDec,
}: {
	label: string;
	price: number;
	qty: number;
	onInc: () => void;
	onDec: () => void;
}) {
	return (
		<div className="flex items-center justify-between py-3">
			<div>
				<span className="block font-medium text-sm">{label}</span>
				<span className="text-muted-foreground text-xs">
					{formatCurrency({ amount: price, locale: "fr-DZ", currency: "DZD" })}
				</span>
			</div>
			<div className="flex items-center gap-3">
				<Button
					type="button"
					variant="outline"
					disabled={qty <= 0}
					onClick={onDec}
				>
					−
				</Button>
				<span className="w-5 text-center font-semibold text-sm tabular-nums">
					{qty}
				</span>
				<Button type="button" variant="outline" onClick={onInc}>
					+
				</Button>
			</div>
		</div>
	);
}
