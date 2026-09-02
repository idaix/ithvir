import { createHash } from "node:crypto";
import prisma from "@ithvir/db";
import { TRPCError } from "@trpc/server";

export type TripViewIdentity = {
	sessionId?: string | null;
	referrer?: string | null;
	ip?: string | null;
	userAgent?: string | null;
};

export type RecordViewInput = TripViewIdentity & {
	organizationSlug: string;
	tripSlug: string;
};

// Example fix for the salt guardrail:
// const IP_HASH_SALT = process.env.VIEW_IP_SALT;
// if (!IP_HASH_SALT) {
// 	throw new Error("VIEW_IP_SALT environment variable is required.");
// }

/**
 * Hashes a raw IP with a server-side salt so visitor identity is never stored
 * as personally recoverable data. The salt should be rotated per deployment.
 */
function getIpHashSalt(): string {
	const salt = process.env.VIEW_IP_SALT;
	if (!salt) {
		throw new Error("VIEW_IP_SALT environment variable is required.");
	}
	return salt;
}

export function hashIp(ip: string): string {
	const salt = getIpHashSalt();
	return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

const BOT_PATTERN =
	/(bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|twitterbot|twitbot|linkedinbot|embedly|quora link|pinterest|pinterestbot|prerender|headlesschrome|python-requests|go-http-client|curl|wget)/i;

/**
 * Lightweight bot filter so automated traffic does not inflate interest metrics.
 */
export function isBotUserAgent(userAgent?: string | null): boolean {
	if (!userAgent) return false;
	return BOT_PATTERN.test(userAgent);
}

export const TripViewService = {
	/**
	 * Records an anonymous view of a published trip page. Unknown or unpublished
	 * trips throw NOT_FOUND so non-public traffic is never counted.
	 */
	async record(input: RecordViewInput): Promise<{ recorded: boolean }> {
		if (isBotUserAgent(input.userAgent)) {
			return { recorded: false };
		}

		const trip = await prisma.trip.findFirst({
			where: {
				slug: input.tripSlug,
				organization: { slug: input.organizationSlug },
			},
			select: { id: true, status: true },
		});

		if (trip?.status !== "PUBLISHED") {
			throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });
		}

		await prisma.tripView.create({
			data: {
				tripId: trip.id,
				sessionId: input.sessionId?.trim() || null,
				ipHash: input.ip ? hashIp(input.ip) : null,
				userAgent: input.userAgent?.slice(0, 500) || null,
				referrer: input.referrer?.slice(0, 2000) || null,
			},
		});

		return { recorded: true };
	},
};
