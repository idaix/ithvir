export const PRICING_TIERS = ["Adult", "Child", "Infant"] as const;
export type PricingTierName = typeof PRICING_TIERS[number];

export interface PricingTierConfig {
  name: PricingTierName;
  isRequired: boolean;
  defaultMinAge: number;
  defaultMaxAge: number | null;
}

export const PRICING_TIERS_CONFIG: Record<PricingTierName, PricingTierConfig> = {
  Adult: {
    name: "Adult",
    isRequired: true,
    defaultMinAge: 18,
    defaultMaxAge: null,
  },
  Child: {
    name: "Child",
    isRequired: false,
    defaultMinAge: 2,
    defaultMaxAge: 12,
  },
  Infant: {
    name: "Infant",
    isRequired: false,
    defaultMinAge: 0,
    defaultMaxAge: 2,
  },
};
