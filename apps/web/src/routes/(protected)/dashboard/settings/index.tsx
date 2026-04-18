import { ModeToggle } from "@/components/mode-toggle";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)/dashboard/settings/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div>
      <ModeToggle />
    </div>
  );
}
