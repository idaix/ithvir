import { auth } from "@ithvir/auth";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";

export async function createContext({ req }: CreateFastifyContextOptions) {
	const session = await auth.api.getSession({
		headers: fromNodeHeaders(req.headers),
	});

	// expose ip and user agent for views tracking
	return {
		session,
		request: {
			ip: typeof req.ip === "string" ? req.ip : null,
			userAgent:
				typeof req.headers["user-agent"] === "string"
					? req.headers["user-agent"]
					: null,
		},
	};
}

export type Context = Awaited<ReturnType<typeof createContext>>;
