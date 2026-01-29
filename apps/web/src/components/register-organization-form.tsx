import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import Loader from "./loader";
import { Button } from "./ui/button";
import { Input } from "./ui/input-radix";
import { Label } from "./ui/label";
import { ArrowRight } from "lucide-react";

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

          // locationId - We can add location :)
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
        <p className="mt-4 text-gray-600 text-center">
          Setting up your agency… This won't take more than a few seconds.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="space-y-6"
      >
        <div>
          <form.Field name="name">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name} className="text-base font-medium">
                  Agency name
                </Label>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Example: Sahara Adventure, Atlas Explorer, Dz Trips"
                  className="h-12 text-base"
                />
                <p className="text-sm text-muted-foreground">
                  This is the name your clients will see when booking your
                  trips.
                </p>
                {field.state.meta.errors.map((error) => (
                  <p
                    key={error?.message}
                    className="text-sm text-destructive font-medium"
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
            <div className="space-y-3">
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold cursor-pointer"
                disabled={!state.canSubmit || state.isSubmitting}
              >
                {state.isSubmitting ? (
                  "Setting up your agency…"
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Create my agency
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
