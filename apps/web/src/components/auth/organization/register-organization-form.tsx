import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import z from "zod";
import Loader from "@/components/loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input-radix";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export default function RegisterOrganizationForm() {
	const navigate = useNavigate({
		from: "/",
	});
	const { isPending } = authClient.useSession();

	const form = useForm({
		defaultValues: {
			name: "",
		},
		onSubmit: async ({ value }) => {
			const slug = value.name
				.trim()
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-");

			await authClient.organization.create(
				{
					name: value.name,
					slug,
				},
				{
					onSuccess: () => {
						navigate({
							to: "/dashboard",
						});
						toast.success(
							"🚀 Your agency is ready! Welcome to your dashboard.",
						);
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: z.object({
				name: z.string().min(2, "Name must be at least 2 characters"),
			}),
		},
	});

	if (isPending) {
		return (
			<div className="flex flex-col items-center justify-center py-8">
				<Loader />
				<p className="mt-4 text-center text-muted-foreground">
					Setting up your agency… This won't take more than a few seconds.
				</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-md">
			<form
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
				className="space-y-3"
			>
				<div>
					<form.Field name="name">
						{(field) => (
							<div className="space-y-2">
								<Label htmlFor={field.name} className="text-muted-foreground">
									Company’s brand/public name
								</Label>
								<Input
									id={field.name}
									name={field.name}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									placeholder="✨"
									className="bg-white"
								/>

								{field.state.meta.errors.map((error) => (
									<p
										key={error?.message}
										className="font-medium text-destructive text-sm"
									>
										{error?.message}
									</p>
								))}
							</div>
						)}
					</form.Field>
				</div>

				<form.Subscribe>
					{(state) => (
						<Button
							type="submit"
							size="lg"
							className="w-full"
							disabled={!state.canSubmit || state.isSubmitting}
						>
							{state.isSubmitting ? (
								"Setting up your agency…"
							) : (
								<span className="flex items-center justify-center gap-2">
									Create my agency
									<ArrowRight className="h-4 w-4" />
								</span>
							)}
						</Button>
					)}
				</form.Subscribe>
			</form>
		</div>
	);
}
