import { CheckCircle2 } from "lucide-react";
import { PublicLink } from "./public-link";
import { QRCodeCard } from "./qr-code-card";

interface PublishedStateProps {
  url: string;
  slug?: string;
}

export function PublishedState({ url, slug }: PublishedStateProps) {
  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-1 space-y-6 bg-card border rounded-xl p-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-green-500" />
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

      <QRCodeCard url={url} slug={slug} />
    </div>
  );
}
