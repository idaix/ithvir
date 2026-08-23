import { Rocket, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

interface UnpublishedStateProps {
  tripId: string;
  isPending: boolean;
  onPublish: () => void;
}

export function UnpublishedState({
  tripId,
  isPending,
  onPublish,
}: UnpublishedStateProps) {
  const { data: readiness, isLoading: isCheckingReadiness } = useQuery(
    trpc.trip.checkPublishReadiness.queryOptions({ tripId }),
  );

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

      {isCheckingReadiness ? (
        <Spinner />
      ) : readiness && !readiness.ready ? (
        <Alert variant="warning" className="max-w-sm text-left">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Almost there!</AlertTitle>
          <AlertDescription>
            <p className="mb-2">
              Please complete the following before publishing:
            </p>
            <ul className="list-disc list-inside space-y-1">
              {readiness.missing.map((item) => (
                <li key={item} className="capitalize">
                  {item}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : readiness?.ready ? (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle2 className="h-4 w-4" />
          <span>All requirements met</span>
        </div>
      ) : null}

      <Button
        onClick={onPublish}
        disabled={isPending || isCheckingReadiness || !readiness?.ready}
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
