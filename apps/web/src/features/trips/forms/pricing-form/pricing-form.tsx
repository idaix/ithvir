import { PRICING_TIERS_CONFIG } from "@ithvir/api/constants/pricing";
import { useMutation } from "@tanstack/react-query";
import { Plus, Trash } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { queryClient, trpc } from "@/utils/trpc";
import type { ITripInitialData } from "../../type";
import { useStepper } from "../stepper";
import StepperAction from "../stepper-action";

interface PricingStateItem {
	id: string;
	name: "Adult" | "Child" | "Infant";
	price: number;
	minAge: number | null;
	maxAge: number | null;
	enabled: boolean;
}

export function PricingForm({ initialData }: ITripInitialData) {
	const stepper = useStepper();

	// The state will hold the list of price tiers
	const [prices, setPrices] = useState<PricingStateItem[]>(() => {
		const adultSaved = initialData?.prices?.find((p) => p.name === "Adult");
		const childSaved = initialData?.prices?.find((p) => p.name === "Child");
		const infantSaved = initialData?.prices?.find((p) => p.name === "Infant");

		return [
			{
				id: adultSaved?.id || "",
				name: "Adult" as const,
				price: adultSaved ? Number(adultSaved.price) : 0,
				minAge: adultSaved
					? (adultSaved.minAge ?? PRICING_TIERS_CONFIG.Adult.defaultMinAge)
					: PRICING_TIERS_CONFIG.Adult.defaultMinAge,
				maxAge:
					adultSaved !== undefined
						? adultSaved.maxAge
						: PRICING_TIERS_CONFIG.Adult.defaultMaxAge,
				enabled: true,
			},
			{
				id: childSaved?.id || "",
				name: "Child" as const,
				price: childSaved ? Number(childSaved.price) : 0,
				minAge: childSaved
					? (childSaved.minAge ?? PRICING_TIERS_CONFIG.Child.defaultMinAge)
					: PRICING_TIERS_CONFIG.Child.defaultMinAge,
				maxAge:
					childSaved !== undefined
						? childSaved.maxAge
						: PRICING_TIERS_CONFIG.Child.defaultMaxAge,
				enabled: !!childSaved,
			},
			{
				id: infantSaved?.id || "",
				name: "Infant" as const,
				price: infantSaved ? Number(infantSaved.price) : 0,
				minAge: infantSaved
					? (infantSaved.minAge ?? PRICING_TIERS_CONFIG.Infant.defaultMinAge)
					: PRICING_TIERS_CONFIG.Infant.defaultMinAge,
				maxAge:
					infantSaved !== undefined
						? infantSaved.maxAge
						: PRICING_TIERS_CONFIG.Infant.defaultMaxAge,
				enabled: !!infantSaved,
			},
		];
	});

	const [addons, setAddons] = useState(
		initialData?.addons?.length
			? initialData.addons.map((a) => ({
					id: a.id,
					label: a.label,
					price: Number(a.price),
				}))
			: [],
	);

	const [hasChanged, setHasChanged] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const upsertPricesMutation = useMutation(
		trpc.trip.upsertPrices.mutationOptions(),
	);
	const upsertAddonMutation = useMutation(
		trpc.trip.upsertAddon.mutationOptions(),
	);
	const deleteAddonMutation = useMutation(
		trpc.trip.deleteAddon.mutationOptions(),
	);

	const handleChange = (
		index: number,
		field: "price" | "minAge" | "maxAge" | "enabled",
		value: unknown,
	) => {
		const updated = [...prices];
		let typedValue = value;
		if (field === "price" || field === "minAge" || field === "maxAge") {
			if (value === "" || value === null || value === undefined) {
				typedValue = null;
			} else {
				typedValue = Number(value);
			}
		}
		updated[index] = {
			...updated[index],
			[field]: typedValue,
		} as PricingStateItem;
		setPrices(updated);
		setHasChanged(true);
	};

	const handleCreateAddon = () => {
		setAddons([...addons, { id: "", label: "", price: 0 }]);
		setHasChanged(true);
	};

	const handleAddonChange = (
		index: number,
		field: "label" | "price",
		value: string | number,
	) => {
		const updated = [...addons];
		updated[index] = { ...updated[index], [field]: value as never };
		setAddons(updated);
		setHasChanged(true);
	};

	const handleRemoveAddon = (index: number) => {
		const updated = addons.filter((_, i) => i !== index);
		setAddons(updated);
		setHasChanged(true);
	};

	const handleSubmit = async (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!initialData?.id) return;

		if (!hasChanged) {
			stepper.next();
			return;
		}

		// Validate
		const activePrices = prices.filter((p) => p.enabled);
		if (activePrices.length === 0) {
			toast.error("At least one pricing tier must be enabled");
			return;
		}

		for (const p of activePrices) {
			if (p.price < 0) {
				toast.error(`${p.name} price cannot be negative`);
				return;
			}
			if (p.minAge !== null && p.minAge < 0) {
				toast.error(`${p.name} minimum age cannot be negative`);
				return;
			}
			if (p.maxAge !== null && p.maxAge < 0) {
				toast.error(`${p.name} maximum age cannot be negative`);
				return;
			}
			if (p.minAge !== null && p.maxAge !== null && p.minAge > p.maxAge) {
				toast.error(`${p.name} minimum age cannot be greater than maximum age`);
				return;
			}
		}

		for (const a of addons) {
			if (!a.label.trim()) {
				toast.error("Add-on labels cannot be empty");
				return;
			}
			if (a.price < 0) {
				toast.error("Add-on prices cannot be negative");
				return;
			}
		}

		setIsSubmitting(true);
		try {
			await upsertPricesMutation.mutateAsync({
				tripId: initialData.id,
				prices: activePrices.map((p) => ({
					id: p.id || undefined,
					name: p.name,
					price: Number(p.price),
					minAge: p.minAge,
					maxAge: p.maxAge,
				})),
			});

			const currentAddonIds = new Set(
				initialData.addons?.map((a) => a.id) || [],
			);
			const newAddonIds = new Set(addons.filter((a) => a.id).map((a) => a.id));
			const deletedIds = [...currentAddonIds].filter(
				(id) => !newAddonIds.has(id),
			);

			if (deletedIds.length > 0) {
				await Promise.all(
					deletedIds.map((id) => deleteAddonMutation.mutateAsync({ id })),
				);
			}

			if (addons.length > 0) {
				await Promise.all(
					addons.map((addon) =>
						upsertAddonMutation.mutateAsync({
							id: addon.id || undefined,
							tripId: initialData.id,
							label: addon.label,
							price: Number(addon.price),
						}),
					),
				);
			}

			toast.success("Pricing and add-ons saved successfully");
			await queryClient.invalidateQueries(
				trpc.trip.getByTripId.queryFilter({ id: initialData.id }),
			);
			setHasChanged(false);
			stepper.next();
		} catch (error: unknown) {
			toast.error(
				error instanceof Error ? error.message : "Failed to save changes",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-10">
			{/* Pricing Tiers */}
			<div className="space-y-4">
				<div>
					<h3 className="font-semibold text-foreground text-sm">
						Pricing Tiers
					</h3>
					<p className="mt-0.5 text-muted-foreground text-xs">
						Set the base prices and age limits for each participant category.
					</p>
				</div>

				<div className="space-y-4">
					{prices.map((tier, index) => (
						<div
							key={tier.id}
							className="flex w-full flex-wrap items-end gap-2 border-border border-b py-2 pb-4 *:flex-b-50 *:grow last:border-b-0"
						>
							{/* Enable Toggle (only for Child and Infant; Adult is checked and disabled) */}
							<div className="flex h-9 items-center justify-center">
								<Checkbox
									checked={tier.enabled}
									disabled={tier.name === "Adult"}
									onCheckedChange={(checked) =>
										handleChange(index, "enabled", !!checked)
									}
									id={`tier-enabled-${tier.name}`}
								/>
							</div>

							{/* Tier Name Label */}
							<div className="w-20 shrink-0">
								<span className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
									Tier
								</span>
								<span className="flex h-9 items-center font-semibold text-sm">
									{tier.name}
								</span>
							</div>

							{/* Min Age Input */}
							<div className="w-20 shrink-0">
								<label
									htmlFor={`min-age-${tier.name}`}
									className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
								>
									Min Age
								</label>
								<Input
									type="number"
									min={0}
									placeholder="0"
									value={tier.minAge ?? ""}
									disabled={!tier.enabled}
									id={`min-age-${tier.name}`}
									onChange={(e) =>
										handleChange(
											index,
											"minAge",
											e.target.value === "" ? "" : Number(e.target.value),
										)
									}
									className="h-9"
								/>
							</div>

							{/* Max Age Input */}
							<div className="w-20 shrink-0">
								<label
									htmlFor={`max-age-${tier.name}`}
									className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
								>
									Max Age
								</label>
								<Input
									type="number"
									min={0}
									placeholder="No limit"
									value={tier.maxAge ?? ""}
									disabled={!tier.enabled}
									id={`max-age-${tier.name}`}
									onChange={(e) =>
										handleChange(
											index,
											"maxAge",
											e.target.value === "" ? "" : Number(e.target.value),
										)
									}
									className="h-9"
								/>
							</div>

							{/* Price Input */}
							<div className="w-20 shrink-0">
								<label
									htmlFor={`price-${tier.name}`}
									className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
								>
									Price
								</label>
								<div className="relative">
									<Input
										type="number"
										min={0}
										placeholder="0"
										value={tier.price}
										disabled={!tier.enabled}
										id={`price-${tier.name}`}
										onChange={(e) =>
											handleChange(
												index,
												"price",
												e.target.value === "" ? "" : Number(e.target.value),
											)
										}
										className="h-9 pr-12"
									/>
									<span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground text-xs">
										DZD
									</span>
								</div>
							</div>
						</div>
					))}
				</div>
			</div>

			{/* Add-ons */}
			<div className="space-y-4">
				<div>
					<h3 className="font-semibold text-foreground text-sm">
						Optional Add-ons
					</h3>
					<p className="mt-0.5 text-muted-foreground text-xs">
						Extra fees for food, insurance, VIP seat, etc.
					</p>
				</div>

				<div className="space-y-2">
					{addons.map((addon, index) => (
						<div key={addon.id} className="group flex items-start gap-2">
							<div className="flex-1">
								<label
									htmlFor={`addon-label-${index}`}
									className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
								>
									Add-on Label
								</label>
								<Input
									placeholder="e.g. VIP Seat"
									value={addon.label}
									id={`addon-label-${index}`}
									onChange={(e) =>
										handleAddonChange(index, "label", e.target.value)
									}
									className="h-9"
								/>
							</div>
							<div className="w-32">
								<label
									htmlFor={`addon-price-${index}`}
									className="mb-1 block font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
								>
									Price
								</label>
								<div className="relative">
									<Input
										type="number"
										min={0}
										placeholder="0"
										value={addon.price}
										id={`addon-price-${index}`}
										onChange={(e) =>
											handleAddonChange(index, "price", e.target.value)
										}
										className="h-9 pr-12"
									/>
									<span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground text-xs">
										DZD
									</span>
								</div>
							</div>
							<div className="pt-6">
								<Button
									type="button"
									variant="ghost"
									size="icon"
									className="h-9 w-9 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
									onClick={() => handleRemoveAddon(index)}
								>
									<Trash className="h-4 w-4" />
								</Button>
							</div>
						</div>
					))}

					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-9 px-2 text-muted-foreground hover:text-foreground"
						onClick={handleCreateAddon}
					>
						<Plus className="mr-1.5 h-3.5 w-3.5" />
						Add add-on
					</Button>
				</div>
			</div>

			<StepperAction
				pending={isSubmitting}
				changed={hasChanged}
				isNew={!initialData?.id}
			/>
		</form>
	);
}
