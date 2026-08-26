import { useStore } from "@tanstack/react-form";
import { useEffect } from "react";
import { Separator } from "@/components/ui/separator";
import type { ITripInitialData } from "../../type";
import { useStepper } from "../stepper";
import StepperAction from "../stepper-action";
import { useForm } from "./hooks/use-form";
import { useFormMutation } from "./hooks/use-mutation";

export function TitleForm({ initialData }: ITripInitialData) {
	const stepper = useStepper();

	const { update, isPending } = useFormMutation(initialData.id, {
		onSuccess: () => stepper.next(),
	});

	const { form } = useForm({
		tripId: initialData.id,
		title: initialData.title,
		description: initialData.description,
		numberOfDays: initialData.numberOfDays,
		included: initialData?.included,
		excluded: initialData?.excluded,
		update,
		onSuccess: () => stepper.next(),
	});

	// When initialData.title changes (after a successful save + cache invalidation),
	// reset the form to the new server values. This clears the dirty state so
	// isDefaultValue becomes true → StepperAction shows "Continue" instead of "Save".
	useEffect(() => {
		form.reset({
			title: initialData.title ?? "",
			description: initialData.description ?? "",
			isMultiDay: (initialData.numberOfDays ?? 1) > 1,
			numberOfDays: initialData.numberOfDays ?? 1,
			included: initialData?.included,
			excluded: initialData?.excluded,
		});
	}, [
		initialData.title,
		initialData.description,
		initialData.numberOfDays,
		initialData?.included,
		initialData?.excluded,
		form.reset,
	]);

	const [isDefaultValue, isMultiDay] = useStore(form.store, (state) => [
		state.isDefaultValue,
		state.values.isMultiDay,
	]);

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				form.handleSubmit();
			}}
			className="space-y-5"
		>
			<form.AppField name="title">
				{(field) => (
					<>
						<field.TextField
							label="Title"
							placeholder="Tahwissa..."
							type="text"
							description="Choose the best, attractive titles"
						/>
					</>
				)}
			</form.AppField>
			<form.AppField name="description">
				{(field) => (
					<>
						<field.RichTextField
							label="Description"
							placeholder="Add a description"
							description="Add a description"
						/>
					</>
				)}
			</form.AppField>
			<form.AppField name="isMultiDay">
				{(field) => (
					<field.CheckboxField
						label="Multi-day trip"
						description="Check this if the trip lasts more than one day"
					/>
				)}
			</form.AppField>
			{isMultiDay && (
				<form.AppField name="numberOfDays">
					{(field) => (
						<field.NumberField
							label="Number of days"
							description="How many days does this trip last?"
						/>
					)}
				</form.AppField>
			)}

			<div className="relative py-10">
				<Separator />
				<span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-muted-foreground text-xs">
					Optional
				</span>
			</div>

			<form.AppField name="included">
				{(field) => (
					<>
						<field.RichTextField
							label="What's included? (optional)"
							description="List everything that's included in the price. Start a new line for each one. Ensure it's consistent with your descriptions and highlights."
						/>
					</>
				)}
			</form.AppField>
			<form.AppField name="excluded">
				{(field) => (
					<>
						<field.RichTextField
							label="What's not included? (optional)"
							description="Name any optional fees or charges that customers may encounter during the activity. This allows customers to know what to expect."
						/>
					</>
				)}
			</form.AppField>
			<StepperAction
				pending={isPending}
				changed={!isDefaultValue}
				isNew={!initialData.id}
			/>
		</form>
	);
}
