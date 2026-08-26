import { Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface PublicLinkProps {
	url: string;
}

export function PublicLink({ url }: PublicLinkProps) {
	const handleCopy = () => {
		navigator.clipboard.writeText(url);
		toast.success("Link copied to clipboard");
	};

	return (
		<div className="space-y-3 border-t pt-4">
			<label className="font-medium text-sm" htmlFor="public-url">
				Public Link
			</label>
			<div className="flex items-center gap-2 rounded-md border bg-muted/50 p-2">
				<LinkIcon className="ml-1 h-4 w-4 shrink-0 text-muted-foreground" />
				<input
					readOnly
					aria-label="Public URL"
					id="public-url"
					value={url}
					className="min-w-0 flex-1 border-none bg-transparent text-muted-foreground text-sm outline-none"
				/>
				<Button
					variant="secondary"
					size="sm"
					onClick={handleCopy}
					className="shrink-0"
				>
					Copy
				</Button>
			</div>
		</div>
	);
}
