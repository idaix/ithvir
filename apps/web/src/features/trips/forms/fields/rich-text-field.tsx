import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useFieldContext } from "../use-trip-form";

type RichTextFieldProps = {
	label?: string;
	description?: string;
	placeholder?: string;
	style?: "flex" | "normal";
};

export const RichTextField = ({
	label,
	description,
	placeholder = "",
	style = "flex",
}: RichTextFieldProps) => {
	const field = useFieldContext<string>();

	const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

	if (style === "flex") {
		return (
			<Field
				data-invalid={isInvalid}
				className="gap-5 lg:flex lg:flex-row lg:items-start lg:space-y-0"
			>
				<div className="lg:max-w-87.5">
					<FieldLabel htmlFor={field.name}>{label}</FieldLabel>
					<FieldDescription className="hidden lg:block">
						{description}
					</FieldDescription>
				</div>
				<Textarea
					id={field.name}
					value={field.state.value}
					onChange={(e) => field.handleChange(e.target.value)}
					onBlur={field.handleBlur}
					aria-invalid={isInvalid}
					placeholder={placeholder}
					autoComplete="off"
					className="max-h-80 resize-none overflow-y-scroll lg:max-w-125"
				/>
				{isInvalid && <FieldError errors={field.state.meta.errors} />}
			</Field>
		);
	}
	return (
		<Field data-invalid={isInvalid} className="gap-1.5 focus-within:ring-0">
			<div className="flex flex-col gap-1">
				<FieldLabel
					htmlFor={field.name}
					className="font-semibold text-sm tracking-tight"
				>
					{label}
				</FieldLabel>
				{description && (
					<FieldDescription className="text-muted-foreground/80 text-xs">
						{description}
					</FieldDescription>
				)}
			</div>
			<FieldContent>
				<Textarea
					id={field.name}
					value={field.state.value}
					onChange={(e) => field.handleChange(e.target.value)}
					onBlur={field.handleBlur}
					aria-invalid={isInvalid}
					placeholder={placeholder}
					autoComplete="off"
					className="max-h-40 w-full resize-none overflow-y-scroll transition-all duration-200 focus-visible:ring-offset-1"
				/>
				{isInvalid && <FieldError errors={field.state.meta.errors} />}
			</FieldContent>
		</Field>
	);
};
