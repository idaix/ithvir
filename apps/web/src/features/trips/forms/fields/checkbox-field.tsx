import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { useFieldContext } from "../use-trip-form";

type CheckboxFieldProps = {
	label?: string;
	description?: string;
};

export const CheckboxField = ({ label, description }: CheckboxFieldProps) => {
	const field = useFieldContext<boolean>();

	const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

	return (
		<Field data-invalid={isInvalid} orientation="horizontal" className="w-auto">
			<Checkbox
				id={field.name}
				checked={field.state.value}
				onCheckedChange={(checked) => field.handleChange(!!checked)}
				onBlur={field.handleBlur}
				aria-invalid={isInvalid}
			/>
			<FieldContent>
				<FieldLabel
					htmlFor={field.name}
					className="font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
				>
					{label}
				</FieldLabel>
				{description && (
					<FieldDescription className="text-muted-foreground text-xs">
						{description}
					</FieldDescription>
				)}
				{isInvalid && <FieldError errors={field.state.meta.errors} />}
			</FieldContent>
		</Field>
	);
};
