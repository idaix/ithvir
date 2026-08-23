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
    // Check if amount has decimal places
    const hasDecimals = amount % 1 !== 0;

    return new Intl.NumberFormat(targetLocale, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2, // optional: limits to 2 decimal places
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

export const formatPhoneNumber = (phoneString: string | null | undefined) => {
  if (!phoneString) return "—";

  // Clean the input to just numbers and +
  const cleaned = phoneString.trim();

  // Matches Algerian style (+213 followed by 9 digits)
  if (cleaned.startsWith("+213") && cleaned.length === 13) {
    const prefix = cleaned.slice(0, 4); // +213
    const operator = cleaned.slice(4, 7); // 888
    const part1 = cleaned.slice(7, 9); // 88
    const part2 = cleaned.slice(9, 11); // 88
    const part3 = cleaned.slice(11, 13); // 88

    return `${prefix} (0) ${operator} ${part1} ${part2} ${part3}`;
    // Output: +213 (0) 888 88 88 88
  }

  return cleaned; // Fallback if format is unexpected
};

export function ensureHttps(url: string): string {
  return url.startsWith("https://") ? url : `https://${url}`;
}
