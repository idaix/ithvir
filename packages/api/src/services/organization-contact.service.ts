import prisma from "@ithvir/db";
import { TRPCError } from "@trpc/server";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import z from "zod";
import {
  CONTACT_TYPES_CONFIG,
  type ContactType,
  getContactDisplayLabel,
} from "../constants/contacts";

export type ContactDTO = {
  id: string;
  type: ContactType;
  value: string;
  order: number;
  displayLabel: string;
  createdAt: Date;
  updatedAt: Date;
};

type OrganizationContactRecord = {
  id: string;
  type: string;
  value: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export const OrganizationContactService = {
  async list(organizationId: string): Promise<ContactDTO[]> {
    const contacts = await prisma.organizationContact.findMany({
      where: { organizationId },
      orderBy: [{ type: "asc" }, { order: "asc" }],
    });

    return contacts
      .map(toContactDTO)
      .sort(
        (a, b) =>
          CONTACT_TYPES_CONFIG[a.type].order -
            CONTACT_TYPES_CONFIG[b.type].order || a.order - b.order,
      );
  },

  async create(
    input: { type: ContactType; value: string },
    organizationId: string,
  ) {
    const value = normalizeContactValue(input.type, input.value);
    const config = CONTACT_TYPES_CONFIG[input.type];

    return prisma.$transaction(async (tx) => {
      const existingCount = await tx.organizationContact.count({
        where: { organizationId, type: input.type },
      });

      if (!config.allowsMultiple && existingCount > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `${config.label} already exists for this organization`,
        });
      }

      const contact = await tx.organizationContact.create({
        data: {
          organizationId,
          type: input.type,
          value,
          order: existingCount,
        },
      });

      return toContactDTO(contact);
    });
  },

  async update(input: { id: string; value: string }, organizationId: string) {
    const contact = await prisma.organizationContact.findUnique({
      where: { id: input.id },
    });

    if (!contact) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Contact not found" });
    }

    if (contact.organizationId !== organizationId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You do not have access to this contact",
      });
    }

    const value = normalizeContactValue(
      contact.type as ContactType,
      input.value,
    );

    const updated = await prisma.organizationContact.update({
      where: { id: input.id },
      data: { value },
    });

    return toContactDTO(updated);
  },

  async delete(id: string, organizationId: string) {
    return prisma.$transaction(async (tx) => {
      const contact = await tx.organizationContact.findUnique({
        where: { id },
      });

      if (!contact) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Contact not found",
        });
      }

      if (contact.organizationId !== organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have access to this contact",
        });
      }

      const deleted = await tx.organizationContact.delete({
        where: { id },
      });

      await tx.organizationContact.updateMany({
        where: {
          organizationId,
          type: contact.type,
          order: { gt: contact.order },
        },
        data: { order: { decrement: 1 } },
      });

      return toContactDTO(deleted);
    });
  },
};

export function toContactDTO(contact: OrganizationContactRecord): ContactDTO {
  const type = contact.type as ContactType;
  return {
    id: contact.id,
    type,
    value: contact.value,
    order: contact.order,
    displayLabel: getContactDisplayLabel(type, contact.order),
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

// export function normalizeContactValue(type: ContactType, value: string) {
// 	const trimmed = value.trim();
// 	const config = CONTACT_TYPES_CONFIG[type];

// 	if (!trimmed) {
// 		throw new TRPCError({
// 			code: "BAD_REQUEST",
// 			message: `${config.label} value is required`,
// 		});
// 	}

// 	if (config.valueKind === "phone") {
// 		const phoneNumber = parsePhoneNumberFromString(trimmed);
// 		if (!phoneNumber?.isValid()) {
// 			throw new TRPCError({
// 				code: "BAD_REQUEST",
// 				message: `${config.label} must be a valid international phone number`,
// 			});
// 		}
// 		return phoneNumber.number;
// 	}

// 	if (config.valueKind === "email") {
// 		const result = z.email().safeParse(trimmed);
// 		if (!result.success) {
// 			throw new TRPCError({
// 				code: "BAD_REQUEST",
// 				message: `${config.label} must be a valid email address`,
// 			});
// 		}
// 		return trimmed.toLowerCase();
// 	}

// 	const result = z.url().safeParse(trimmed);
// 	if (!result.success) {
// 		throw new TRPCError({
// 			code: "BAD_REQUEST",
// 			message: `${config.label} must be a valid URL`,
// 		});
// 	}

// 	const url = new URL(trimmed);
// 	if (url.protocol !== "http:" && url.protocol !== "https:") {
// 		throw new TRPCError({
// 			code: "BAD_REQUEST",
// 			message: `${config.label} must be an http or https URL`,
// 		});
// 	}

// 	return url.toString();
// }

const SOCIAL_URL_PATTERNS: Partial<Record<ContactType, RegExp>> = {
  INSTAGRAM: /^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i,
  FACEBOOK: /^(?:https?:\/\/)?(?:www\.)?facebook\.com\//i,
  TIKTOK: /^(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@?/i,
  LINKEDIN: /^(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\//i,
};

function toHandle(type: ContactType, raw: string): string {
  const domainPattern = SOCIAL_URL_PATTERNS[type];
  let value = domainPattern ? raw.replace(domainPattern, "") : raw;
  return value.replace(/^@/, "").replace(/\/+$/, "");
}

export function normalizeContactValue(type: ContactType, value: string) {
  const trimmed = value.trim();
  const config = CONTACT_TYPES_CONFIG[type];
  if (!trimmed) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `${config.label} value is required`,
    });
  }

  if (config.valueKind === "phone") {
    const phoneNumber = parsePhoneNumberFromString(trimmed);
    if (!phoneNumber?.isValid()) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `${config.label} must be a valid international phone number`,
      });
    }
    return phoneNumber.number;
  }

  if (config.valueKind === "email") {
    const result = z.email().safeParse(trimmed);
    if (!result.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `${config.label} must be a valid email address`,
      });
    }
    return trimmed.toLowerCase();
  }

  if (config.valueKind === "handle") {
    const handle = toHandle(type, trimmed);
    if (!/^[a-zA-Z0-9._-]{1,30}$/.test(handle)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `${config.label} must be a valid username`,
      });
    }
    return handle;
  }

  if (config.valueKind === "url") {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    const result = z.url().safeParse(withProtocol);
    if (!result.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `${config.label} must be a valid URL`,
      });
    }

    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `${config.label} must be an http or https URL`,
      });
    }
    return url.toString();
  }

  // valueKind === "url" (WEBSITE only, at this point)
  const result = z.url().safeParse(trimmed);
  if (!result.success) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `${config.label} must be an http or https URL`,
    });
  }
  const url = new URL(trimmed);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `${config.label} must be an http or https URL`,
    });
  }
  return url.toString();
}
