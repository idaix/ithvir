import { CheckCircle2, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { PublicLink } from "./public-link";
import { QRCodeCard } from "./qr-code-card";

interface PublishedStateProps {
	url: string;
	slug?: string;
	onUnpublish?: () => void;
	isPending?: boolean;
}

export function PublishedState({
	url,
	slug,
	onUnpublish,
	isPending,
}: PublishedStateProps) {
	return (
		<div className="flex flex-col gap-6 md:flex-row">
			<div className="flex flex-1 flex-col justify-between space-y-6 rounded-xl border bg-card p-6">
				<div className="space-y-6">
					<div className="flex items-center gap-3">
						<CheckCircle2 className="h-8 w-8 text-success" />
						<div>
							<h3 className="font-bold text-xl tracking-tight">
								Trip Published!
							</h3>
							<p className="text-muted-foreground text-sm">
								Your trip is now live and accessible to the public.
							</p>
						</div>
					</div>

					<PublicLink url={url} />
				</div>

				{onUnpublish && (
					<div className="mt-6 flex flex-col justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center">
						<div className="space-y-0.5">
							<h4 className="font-semibold text-sm tracking-tight">
								Unpublish trip
							</h4>
							<p className="text-muted-foreground text-xs">
								Take this trip offline so clients can no longer view or book it.
							</p>
						</div>
						<Button
							variant="destructive"
							size="sm"
							onClick={onUnpublish}
							disabled={isPending}
							className="shrink-0"
						>
							{isPending ? (
								<Spinner className="mr-2 h-4 w-4" />
							) : (
								<EyeOff className="mr-2 h-4 w-4" />
							)}
							Unpublish
						</Button>
					</div>
				)}
			</div>

			<QRCodeCard url={url} slug={slug} />
		</div>
	);
}
