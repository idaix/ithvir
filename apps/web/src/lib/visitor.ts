const VISITOR_ID_KEY = "ithvir_visitor_id";

/**
 * A stable anonymous identity used to de-duplicate views into "unique visitors".
 * Generated once per browser and kept in localStorage; never tied to a user account.
 */
export function getOrCreateVisitorId(): string {
	if (typeof window === "undefined") return crypto.randomUUID();

	const existing = window.localStorage.getItem(VISITOR_ID_KEY);
	if (existing) return existing;

	const next = crypto.randomUUID();
	window.localStorage.setItem(VISITOR_ID_KEY, next);
	return next;
}
