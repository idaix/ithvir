import { useState } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import { useStepper } from "../stepper";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import StepperAction from "../stepper-action";
import type { ITripForm } from "../../type";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash, Plus } from "lucide-react";

export function PricingForm({ initialData }: ITripForm) {
  const stepper = useStepper();

  // The state will hold the list of price tiers
  const [prices, setPrices] = useState(
    initialData?.prices?.length
      ? initialData.prices.map((p) => ({
          id: p.id,
          name: p.name,
          price: Number(p.price),
        }))
      : [{ id: "", name: "Adult", price: 0 }],
  );

  const [hasChanged, setHasChanged] = useState(false);

  const upsertPricesMutation = useMutation(
    trpc.trip.upsertPrices.mutationOptions({
      onSuccess: async () => {
        toast.success("Prices saved successfully");
        if (initialData?.id) {
          await queryClient.invalidateQueries(
            trpc.trip.getByTripId.queryFilter({ id: initialData.id }),
          );
        }
        setHasChanged(false);
        stepper.next();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const handleCreatePricing = () => {
    setPrices([...prices, { id: "", name: "", price: 0 }]);
    setHasChanged(true);
  };

  const handleChange = (
    index: number,
    field: "name" | "price",
    value: string | number,
  ) => {
    const updated = [...prices];
    updated[index] = { ...updated[index], [field]: value as never };
    setPrices(updated);
    setHasChanged(true);
  };

  const handleRemove = (index: number) => {
    const updated = prices.filter((_, i) => i !== index);
    setPrices(updated);
    setHasChanged(true);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!initialData?.id) return;

    if (!hasChanged) {
      stepper.next();
      return;
    }

    // Validate
    if (prices.length === 0) {
      toast.error("Add at least one price tier");
      return;
    }
    for (const p of prices) {
      if (!p.name.trim()) {
        toast.error("Price names cannot be empty");
        return;
      }
      if (p.price < 0) {
        toast.error("Prices cannot be negative");
        return;
      }
    }

    upsertPricesMutation.mutate({
      tripId: initialData.id,
      prices: prices.map((p) => ({
        id: p.id || undefined,
        name: p.name,
        price: Number(p.price),
      })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h3 className="text-sm font-medium">Basic Pricing</h3>
          <p className="text-xs text-muted-foreground">
            Add price tiers for different categories (e.g. Adult, Child).
          </p>
        </div>
        {/* Toggle Mode header */}
        <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
          <Button
            variant="secondary"
            size="sm"
            type="button"
            className="pointer-events-none h-7 px-3 text-xs"
          >
            Basic
          </Button>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            disabled
            className="h-7 px-3 text-xs opacity-50"
          >
            Advanced (Soon)
          </Button>
        </div>
      </div>

      <div className="rounded-md border p-1 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground text-xs bg-muted/30">
              <th className="pb-2 pt-2 px-3 font-medium w-3/5">Tier Name</th>
              <th className="pb-2 pt-2 px-3 font-medium">Price</th>
              <th className="pb-2 pt-2 px-3 font-medium w-10"></th>
            </tr>
          </thead>
          <tbody>
            {prices.map((tier, index) => (
              <tr
                key={index}
                className="border-b last:border-0 group hover:bg-muted/30 transition-colors"
              >
                <td className="py-2 px-2">
                  <Input
                    placeholder="e.g. Adult"
                    value={tier.name}
                    onChange={(e) =>
                      handleChange(index, "name", e.target.value)
                    }
                    className="h-8 border-transparent focus-visible:ring-1 bg-transparent"
                  />
                </td>
                <td className="py-2 px-2">
                  <div className="relative">
                    <Input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={tier.price}
                      onChange={(e) =>
                        handleChange(index, "price", e.target.value)
                      }
                      className="h-8 border-transparent focus-visible:ring-1 pr-10 bg-transparent"
                    />
                    <span className="absolute right-3 top-2 text-xs text-muted-foreground pointer-events-none">
                      DZD
                    </span>
                  </div>
                </td>
                <td className="py-2 pr-2 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleRemove(index)}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="p-2 border-t bg-muted/10">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full border border-dashed rounded-lg text-muted-foreground hover:text-foreground h-9"
            onClick={handleCreatePricing}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add tier
          </Button>
        </div>
      </div>

      <StepperAction
        pending={upsertPricesMutation.isPending}
        changed={hasChanged}
        isNew={!initialData?.id}
      />
    </form>
  );
}
