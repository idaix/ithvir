export const CONTACT_TYPES = [
	"MOBILE",
	"WHATSAPP",
	"EMAIL",
	"WEBSITE",
	"INSTAGRAM",
	"FACEBOOK",
	"TIKTOK",
	"LINKEDIN",
] as const;

export type ContactType = (typeof CONTACT_TYPES)[number];

export type ContactValueKind = "phone" | "email" | "url";

export interface ContactTypeConfig {
	type: ContactType;
	label: string;
	valueKind: ContactValueKind;
	allowsMultiple: boolean;
	order: number;
}

export const CONTACT_TYPES_CONFIG: Record<ContactType, ContactTypeConfig> = {
	MOBILE: {
		type: "MOBILE",
		label: "Mobile",
		valueKind: "phone",
		allowsMultiple: true,
		order: 0,
	},
	WHATSAPP: {
		type: "WHATSAPP",
		label: "WhatsApp",
		valueKind: "phone",
		allowsMultiple: false,
		order: 1,
	},
	EMAIL: {
		type: "EMAIL",
		label: "Email",
		valueKind: "email",
		allowsMultiple: false,
		order: 2,
	},
	WEBSITE: {
		type: "WEBSITE",
		label: "Website",
		valueKind: "url",
		allowsMultiple: false,
		order: 3,
	},
	INSTAGRAM: {
		type: "INSTAGRAM",
		label: "Instagram",
		valueKind: "url",
		allowsMultiple: false,
		order: 4,
	},
	FACEBOOK: {
		type: "FACEBOOK",
		label: "Facebook",
		valueKind: "url",
		allowsMultiple: false,
		order: 5,
	},
	TIKTOK: {
		type: "TIKTOK",
		label: "TikTok",
		valueKind: "url",
		allowsMultiple: false,
		order: 6,
	},
	LINKEDIN: {
		type: "LINKEDIN",
		label: "LinkedIn",
		valueKind: "url",
		allowsMultiple: false,
		order: 7,
	},
};

export function getContactDisplayLabel(type: ContactType, order: number) {
	const baseLabel = CONTACT_TYPES_CONFIG[type].label;
	return order === 0 ? `${baseLabel} (Main)` : `${baseLabel} ${order + 1}`;
}
