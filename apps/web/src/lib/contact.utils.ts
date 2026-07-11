import type { ContactType } from "@ithvir/api/constants/contacts";

// Cosmetic only — shown as the addon in the input, e.g. "instagram.com/"
export const CONTACT_INPUT_PREFIXES: Partial<Record<ContactType, string>> = {
  WEBSITE: "https://",
  INSTAGRAM: "instagram.com/",
  FACEBOOK: "facebook.com/",
  TIKTOK: "tiktok.com/@",
  LINKEDIN: "linkedin.com/in/",
};
