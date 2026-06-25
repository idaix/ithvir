import { CheckCircle2, EyeOff } from "lucide-react";
import { PublicLink } from "./public-link";
import { QRCodeCard } from "./qr-code-card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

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
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-1 space-y-6 bg-card border rounded-xl p-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-success" />
            <div>
              <h3 className="text-xl font-bold tracking-tight">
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
          <div className="pt-6 mt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h4 className="text-sm font-semibold tracking-tight">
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
