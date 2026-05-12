import { Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface UnpublishedStateProps {
  isPending: boolean;
  onPublish: () => void;
}

export function UnpublishedState({
  isPending,
  onPublish,
}: UnpublishedStateProps) {
  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-8 text-center bg-card border rounded-xl">
      <div className="bg-primary/10 p-4 rounded-full">
        <Rocket className="h-10 w-10 text-primary" />
      </div>

      <div className="space-y-2">
        <h3 className="text-xl font-bold tracking-tight">Ready to launch?</h3>
        <p className="text-muted-foreground max-w-sm mx-auto">
          Your trip is ready to be published. Once published, you'll receive a
          public link and a QR code to share with your customers.
        </p>
      </div>

      <Button
        onClick={onPublish}
        disabled={isPending}
        className="mt-4 px-8"
        size="lg"
      >
        {isPending ? (
          <Spinner className="mr-2" />
        ) : (
          <Rocket className="mr-2 h-4 w-4" />
        )}
        Publish Trip
      </Button>
    </div>
  );
}
