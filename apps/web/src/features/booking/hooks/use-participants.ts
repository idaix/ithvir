import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { PriceItem, AddonItem } from "../types";

function toNum(v: unknown): number {
  return Number(v);
}

export function useParticipants(
  prices: PriceItem[],
  addons: AddonItem[],
  availableSpots: number,
) {
  const [participants, setParticipants] = useState<Record<string, number>>(() =>
    Object.fromEntries(prices.map((p) => [p.id, 0])),
  );

  const [addonQtys, setAddonQtys] = useState<Record<string, number>>(() =>
    Object.fromEntries(addons.map((a) => [a.id, 0])),
  );

  const totalParticipants = useMemo(
    () => Object.values(participants).reduce((a, b) => a + b, 0),
    [participants],
  );

  const participantCost = useMemo(
    () =>
      prices.reduce(
        (sum, p) => sum + toNum(p.price) * (participants[p.id] ?? 0),
        0,
      ),
    [prices, participants],
  );

  const addonCost = useMemo(
    () =>
      addons.reduce(
        (sum, a) => sum + toNum(a.price) * (addonQtys[a.id] ?? 0),
        0,
      ),
    [addons, addonQtys],
  );

  const totalCost = participantCost + addonCost;

  const changeParticipant = useCallback(
    (priceId: string, inc: boolean) => {
      const current = participants[priceId] ?? 0;
      if (inc && totalParticipants >= availableSpots) {
        toast.warning(`Cannot exceed ${availableSpots} participants.`);
        return;
      }
      setParticipants((prev) => ({
        ...prev,
        [priceId]: inc ? current + 1 : Math.max(0, current - 1),
      }));
    },
    [participants, totalParticipants, availableSpots],
  );

  const changeAddon = useCallback((addonId: string, inc: boolean) => {
    setAddonQtys((prev) => ({
      ...prev,
      [addonId]: inc
        ? (prev[addonId] ?? 0) + 1
        : Math.max(0, (prev[addonId] ?? 0) - 1),
    }));
  }, []);

  const reset = useCallback(() => {
    setParticipants(Object.fromEntries(prices.map((p) => [p.id, 0])));
    setAddonQtys(Object.fromEntries(addons.map((a) => [a.id, 0])));
  }, [prices, addons]);

  return {
    participants,
    addonQtys,
    totalParticipants,
    totalCost,
    changeParticipant,
    changeAddon,
    reset,
  };
}
