import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type CurrencyFormatOptions = {
  amount: number;
  currency?: string; // e.g., 'USD', 'EUR', 'GBP'
  locale?: string; // e.g., 'en-US', 'de-DE', 'ja-JP'
  minimumFractionDigits?: number;
};

export const formatCurrency = ({
  amount,
  currency = "USD",
  locale,
}: CurrencyFormatOptions): string => {
  // Fallback to browser locale if none is provided
  const targetLocale =
    locale ||
    (typeof window !== "undefined" ? window.navigator.language : "en-US");

  try {
    return new Intl.NumberFormat(targetLocale, {
      style: "currency",
      currency: currency,
    }).format(amount);
  } catch (error) {
    console.error("Failed to format currency:", error);
    // Safe fallback if the locale or currency code is invalid
    return `${currency} ${amount.toFixed(2)}`;
  }
};

// utils/pluralize.ts
export const pluralize = (
  count: number,
  singular: string,
  plural: string,
): string => {
  return count === 1 ? singular : plural;
};
