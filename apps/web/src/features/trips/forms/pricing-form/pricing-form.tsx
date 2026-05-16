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

  const [addons, setAddons] = useState(
    initialData?.addons?.length
      ? initialData.addons.map((a) => ({
          id: a.id,
          label: a.label,
          price: Number(a.price),
        }))
      : [],
  );

  const [hasChanged, setHasChanged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const upsertPricesMutation = useMutation(
    trpc.trip.upsertPrices.mutationOptions(),
  );
  const upsertAddonMutation = useMutation(
    trpc.trip.upsertAddon.mutationOptions(),
  );
  const deleteAddonMutation = useMutation(
    trpc.trip.deleteAddon.mutationOptions(),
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

  const handleCreateAddon = () => {
    setAddons([...addons, { id: "", label: "", price: 0 }]);
    setHasChanged(true);
  };

  const handleAddonChange = (
    index: number,
    field: "label" | "price",
    value: string | number,
  ) => {
    const updated = [...addons];
    updated[index] = { ...updated[index], [field]: value as never };
    setAddons(updated);
    setHasChanged(true);
  };

  const handleRemoveAddon = (index: number) => {
    const updated = addons.filter((_, i) => i !== index);
    setAddons(updated);
    setHasChanged(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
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

    for (const a of addons) {
      if (!a.label.trim()) {
        toast.error("Add-on labels cannot be empty");
        return;
      }
      if (a.price < 0) {
        toast.error("Add-on prices cannot be negative");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await upsertPricesMutation.mutateAsync({
        tripId: initialData.id,
        prices: prices.map((p) => ({
          id: p.id || undefined,
          name: p.name,
          price: Number(p.price),
        })),
      });

      const currentAddonIds = new Set(
        initialData.addons?.map((a) => a.id) || [],
      );
      const newAddonIds = new Set(addons.filter((a) => a.id).map((a) => a.id));
      const deletedIds = [...currentAddonIds].filter(
        (id) => !newAddonIds.has(id),
      );

      if (deletedIds.length > 0) {
        await Promise.all(
          deletedIds.map((id) => deleteAddonMutation.mutateAsync({ id })),
        );
      }

      if (addons.length > 0) {
        await Promise.all(
          addons.map((addon) =>
            upsertAddonMutation.mutateAsync({
              id: addon.id || undefined,
              tripId: initialData.id,
              label: addon.label,
              price: Number(addon.price),
            }),
          ),
        );
      }

      toast.success("Pricing and add-ons saved successfully");
      await queryClient.invalidateQueries(
        trpc.trip.getByTripId.queryFilter({ id: initialData.id }),
      );
      setHasChanged(false);
      stepper.next();
    } catch (error: any) {
      toast.error(error.message || "Failed to save changes");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Pricing Tiers */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Pricing Tiers
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Set the base prices for each participant category.
          </p>
        </div>

        <div className="space-y-2">
          {prices.map((tier, index) => (
            <div key={index} className="flex items-start gap-2 group">
              <div className="flex-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1 block">
                  Tier Name
                </label>
                <Input
                  placeholder="e.g. Adult"
                  value={tier.name}
                  onChange={(e) => handleChange(index, "name", e.target.value)}
                  className="h-9"
                />
              </div>
              <div className="w-32">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1 block">
                  Price
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={tier.price}
                    onChange={(e) =>
                      handleChange(index, "price", e.target.value)
                    }
                    className="h-9 pr-12"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    DZD
                  </span>
                </div>
              </div>
              <div className="pt-6">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleRemove(index)}
                >
                  <Trash className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-9 px-2"
            onClick={handleCreatePricing}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add tier
          </Button>
        </div>
      </div>

      {/* Add-ons */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Optional Add-ons
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Extra fees for food, insurance, VIP seat, etc.
          </p>
        </div>

        <div className="space-y-2">
          {addons.map((addon, index) => (
            <div key={index} className="flex items-start gap-2 group">
              <div className="flex-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1 block">
                  Add-on Label
                </label>
                <Input
                  placeholder="e.g. VIP Seat"
                  value={addon.label}
                  onChange={(e) =>
                    handleAddonChange(index, "label", e.target.value)
                  }
                  className="h-9"
                />
              </div>
              <div className="w-32">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1 block">
                  Price
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={addon.price}
                    onChange={(e) =>
                      handleAddonChange(index, "price", e.target.value)
                    }
                    className="h-9 pr-12"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    DZD
                  </span>
                </div>
              </div>
              <div className="pt-6">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleRemoveAddon(index)}
                >
                  <Trash className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-9 px-2"
            onClick={handleCreateAddon}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add add-on
          </Button>
        </div>
      </div>

      <StepperAction
        pending={isSubmitting}
        changed={hasChanged}
        isNew={!initialData?.id}
      />
    </form>
  );
}
