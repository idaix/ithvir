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
    <div className="space-y-3 pt-4 border-t">
      <label className="text-sm font-medium">Public Link</label>
      <div className="flex items-center gap-2 bg-muted/50 p-2 border rounded-md">
        <LinkIcon className="h-4 w-4 text-muted-foreground ml-1 shrink-0" />
        <input
          readOnly
          aria-label="Public URL"
          value={url}
          className="bg-transparent border-none outline-none flex-1 text-sm text-muted-foreground min-w-0"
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
