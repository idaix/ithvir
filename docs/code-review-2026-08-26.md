# Code Review — tRPC API package (2026-08-26)

Scope: `packages/api/src/**`, `packages/auth/src/index.ts`, `apps/server/src/index.ts`, `packages/storage/src/presigned.ts`, Prisma schema.

Companion file: [`docs/code-review-fix-tasks.md`](./code-review-fix-tasks.md) — fix tasks in remediation order.

---

## CRITICAL

### 1. Un-awaited `assertTripOwner` — authorization fully bypassed
**File:** `packages/api/src/services/trip.service.ts:361, 384, 412`

```ts
// deleteItinerary (l.361)
assertTripOwner(itinerary.tripId, organizationId);

// upsertPrices (l.384)
assertTripOwner(tripId, organizationId);

// createMediaPresignedUrl (l.412)
assertTripOwner(tripId, organizationId);
```

`assertTripOwner` is `async`; without `await` the returned Promise is discarded and execution continues immediately to the destructive operation. The guard's rejection becomes an unhandled rejection *after* the delete/update already ran. **Trigger:** any org-A member calls `trip.deleteItinerary({id})` / `trip.upsertPrices` with an org-B trip's row id → cross-org deletion/write succeeds. Presigned-upload variant leaks upload URLs into another org's media namespace.

```ts
await assertTripOwner(itinerary.tripId, organizationId);
await assertTripOwner(tripId, organizationId);
await assertTripOwner(tripId, organizationId);
```
Enforce with Biome `lint/correctness/noFloatingPromises` — this class of bug is invisible without it.

---

## HIGH

### 2. Cross-org IDOR via `upsert({ where: { id } })` — ownership checked on the wrong entity
**Files:** `packages/api/src/services/trip.service.ts:328-344` (itinerary), `:858-867` (program itinerary), `:1018-1022` (addon)

```ts
await assertTripOwner(tripId, organizationId);        // verifies INPUT tripId...
return await prisma.tripLocation.upsert({
  where: { id: id || "new" },                         // ...but UPDATE targets client-supplied id
  create: { tripId, ... },
  update: { locationId, type, order, ... },
});
```

The guard validates `input.tripId`, but when `input.id` is set, the `update` branch mutates whatever row has that id — regardless of which trip/org owns it. **Trigger:** public `trip.getAll`/`getByTripId` (see #5) hand out every org's `tripLocation`/`tripAddon`/`tripItinerary` ids; attacker sends their own `tripId` + a foreign `id` and rewrites/deletes other tenants' content. Same flaw in `TripProgramService.upsertItinerary` (guard is on `programId`, mutation on `id`) and `TripAddonService.upsert`. The `id || "new"` sentinel is also an anti-pattern.

```ts
async upsertItinerary(input, organizationId) {
  await assertTripOwner(input.tripId, organizationId);

  if (input.id) {
    const existing = await prisma.tripLocation.findUnique({
      where: { id: input.id },
      select: { tripId: true },
    });
    if (!existing || existing.tripId !== input.tripId) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Itinerary not found" });
    }
  }
  // ... proceed with upsert/create
}
```
Better: extract one generic guard (see #17) instead of repeating this in three services.

### 3. Revoked members retain full access — `isMember` is cached and org-agnostic
**Files:** `packages/auth/src/index.ts:66-79`, `packages/api/src/index.ts:30-41`

```ts
// auth: computed once at getSession, arbitrary member row, no org filter
const memberRecord = await ctx.context.adapter.findOne({
  model: "member",
  where: [{ field: "userId", value: user.id }],
});
return { user, session: { ...session, isMember: !!memberRecord } };

// api: middleware trusts the flag, never validates activeOrganizationId
if (!ctx.session.session.isMember) throw new TRPCError({ code: "UNAUTHORIZED" });
```

Two failures: (a) `findOne` has no `orderBy` and no organization predicate — `isMember` means "belongs to *some* org", not "belongs to the org being acted on"; (b) when a membership is revoked, better-auth does not rewrite the existing session row's `activeOrganizationId`, and nothing re-checks liveness — the ex-member keeps a working `organizationProcedure` session until the cookie expires. Also: `UNAUTHORIZED` is wrong here — the user *is* authenticated; this is `FORBIDDEN`.

```ts
export const organizationProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const activeOrganizationId = ctx.session.session.activeOrganizationId;
  if (!activeOrganizationId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "No active organization" });
  }
  const member = await prisma.member.findFirst({
    where: { userId: ctx.session.user.id, organizationId: activeOrganizationId },
    select: { role: true },
  });
  if (!member) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not a member of this organization" });
  }
  return next({
    ctx: { organization: { id: activeOrganizationId, role: member.role } },
  });
});
```

### 4. Zero RBAC — every member role is implicitly owner/admin
**Files:** `packages/api/src/index.ts:30-41` and every `organizationProcedure` call site

better-auth's `organization()` plugin stores per-member `role` (OWNER/ADMIN/MEMBER), and `admin()` is installed, but no procedure ever consults a role. Any lowest-tier member can publish/unpublish trips, archive, delete itineraries, and read `booking.listClients` (guest names, phones, emails, spend). Fix in the same middleware as #3 (attach `role` to `ctx.organization`), then add composable role gates:

```ts
export const orgAdminProcedure = organizationProcedure.use(({ ctx, next }) => {
  if (!["OWNER", "ADMIN"].includes(ctx.organization.role)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Insufficient role" });
  }
  return next();
});
```

### 5. Public endpoints dump every tenant's unpublished data
**Files:** `packages/api/src/routers/trip.router.ts:12-14, 41-45`; `packages/api/src/services/trip.service.ts:55-71, 132-150`

```ts
getAll: publicProcedure.query(async () => {
  return await TripService.getAll();          // no where clause, no auth
}),
getByTripId: publicProcedure
  .input(z.object({ id: z.string() }))
  .query(async ({ input }) => {
    return await TripService.getByTripId(input.id);   // returns DRAFT/ARCHIVED too
  }),
```

Unauthenticated users can enumerate every organization's drafts, archived trips, internal prices, addons, and row ids (which feed exploit #2). Either delete them, make them `organizationProcedure`-scoped, or restrict to published-only via the existing `assertTripPublished` path.

---

## MEDIUM

### 6. `activeOrganizationId as string` casts scattered across routers; null-handling done 3 different ways
**Files:** `packages/api/src/routers/trip.router.ts:77, 110, 122, 142, 157, 164, 183, 208, 215, 227, 235, 243, 272`; `trip-calendar.router.ts:30, 47, 54`; `trip-program.router.ts:21, 28, 50, 57`

Three coexisting patterns: explicit null-check + throw (`trip.router.ts:16-24`, `booking.router.ts:36-42`), a local `assertOrgId` helper (`organization.router.ts:8-17`, `trip.router.ts:290` — which some call sites pointlessly `await` even though it returns `void`), and bare `as string` lies to the compiler. With a cast, a null `activeOrganizationId` reaches services as `null` and only fails incidentally inside `assertTripOwner`. Fix once in middleware (#3) and delete all per-procedure extraction:

```ts
// before, in every mutation:
const organizationId = ctx.session.session.activeOrganizationId as string;

// after:
.mutation(async ({ input, ctx }) => {
  return TripService.archive(input.tripId, ctx.organization.id); // typed string, guaranteed member
});
```

### 7. `checkPublishReadiness` has no organization scoping at all
**Files:** `packages/api/src/routers/trip.router.ts:224-230`; `packages/api/src/services/trip.service.ts:452-493`

Any member of any org can probe arbitrary `tripId`s and learn their completeness checklist plus existence — cross-tenant info disclosure. Signature should mirror `publish`: `(tripId, organizationId)` with `assertTripOwner` inside.

### 8. Booking authz enforced in the router by a throwaway pre-fetch; service is org-blind
**Files:** `packages/api/src/routers/booking.router.ts:109-117`; `packages/api/src/services/booking.service.ts:267-294`

```ts
// router: check-then-act across two separate calls
await BookingService.getById(input.bookingId, organizationId); // result discarded
return await BookingService.updateStatus({ bookingId, ... });  // service never sees organizationId
```

`updateStatus` re-fetches the booking inside its transaction and performs no org comparison — correctness rests entirely on callers remembering to pre-check. Pass `organizationId` into the service and assert it on the fetched row inside the transaction:

```ts
if (booking.calendar.trip.organizationId !== input.organizationId) {
  throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this booking" });
}
```

### 9. Guest booking accepts DRAFT/ARCHIVED trips and FULL calendars
**File:** `packages/api/src/services/booking.service.ts:134-146`

`tripCalendar` ids are public (returned in `getPublished` payloads), so anyone holding a draft or archived trip's calendar id can create bookings against it, and guests can stack unlimited PENDING bookings on a FULL date. Add trip-status and FULL gates.

### 10. Wrong/masked tRPC error codes in `TripService.update` and `createByTitle`
**Files:** `packages/api/src/services/trip.service.ts:199-210, 173-191`

Every failure — including Prisma `P2025` — surfaces as 500, original error dropped (no `cause`). `createByTitle` duck-types errors via `"code" in error` instead of `instanceof`, claims "title already exists" while the unique constraint is on `slug`. Meanwhile `archive()` (:272-300) does all of this correctly — the file contradicts itself. Centralize a `mapPrismaError(error, fallback)` helper.

### 11. Non-atomic read-modify-write sequences
**Files:** `trip.service.ts:364-377` (delete→shift outside tx), `:495-527` (publish readiness→fetch→update, no tx); `:320-327` + schema `@@unique([tripId, type, order])` (unhandled `P2002` on duplicate `order`); `organization-contact.service.ts:53-72` (count-then-create race for single-value contacts).

Wrap each sequence in `prisma.$transaction`, catch `P2002` via #10's mapper, add DB constraint/retry for contact uniqueness.

### 12. Presigned uploads accept arbitrary content-type; stored media URLs are unvalidated strings
**Files:** `packages/api/src/routers/trip.router.ts:176-180, 196-204`

`contentType: z.string()` → signed PUT with `text/html` → stored-XSS/phishing hosted under your bucket origin. `upsertMedias` persists `javascript:` or off-site URLs rendered by the web app. Constrain both with allowlists.

### 13. `combineDateAndTime` builds times in server-local timezone
**File:** `packages/api/src/services/trip.service.ts:667-672`

`setHours` interprets wall-clock in server TZ while dates arrive UTC (`z.coerce.date()`); TZ-dependent behavior + DST bugs in `setDate`. Use `setUTCHours` (after deciding canonical TZ).

### 14. `update` lets `numberOfDays` drift from existing calendars
**File:** `packages/api/src/services/trip.service.ts:194-211` (+ calendar auto-computed `endingDate` at :694-695)

Changing `numberOfDays` leaves existing calendars with stale `endingDate`, feeding `runExpiryCheck` and availability math. Forbid the change once calendars exist, or recompute in the same transaction.

### 15. Preview token store: unbounded memory, lost on restart/redeploy, lazy expiry sweep
**File:** `packages/api/src/services/trip.service.ts:902-936`

Entries evicted only when replayed; `generateToken` uncapped → memory growth; restart invalidates shared links. Persist tokens or mint stateless HMAC tokens; rate-limit generation.

---

## LOW

### 16. PII to stdout on every request; ad-hoc logging in library code
**Files:** `packages/api/src/index.ts:15`; `packages/api/src/lib/trip.helpers.ts:50-75`

`console.log("user session", ctx.session.user)` logs email/name/id per request. Route through fastify structured logging / tRPC `onError`.

### 17. Repeated "find row → assert owner → mutate" — extract one ownership guard
**Files:** `trip.service.ts:346-380, 714-757, 816-829, 870-895, 1025-1035`; `organization-contact.service.ts:78-105, 107-142`

Eight near-identical sequences with divergent codes/messages. One generic helper makes forgetting `await` (#1) structurally impossible and fixes enumeration leaks (pick `NOT_FOUND` uniformly for cross-tenant misses).

### 18. Layering violations and duplication
- `organization.router.ts:23-47` — router queries Prisma directly; dumps better-auth `metadata` verbatim to the public.
- Availability math `Math.max(0, places − Σconfirmed)` copy-pasted ×3 (`trip.service.ts:534-544, 595-605, 982-992`); giant include block duplicated across `assertTripPublished`, `getPublishedByOrganization`, `getPreview` → extract `withAvailability(trip)` + `publishedTripInclude`.
- `trip.router.ts:94-97` hand-rolled `z.preprocess` vs `z.coerce.date()` used correctly at `trip-calendar.router.ts:22`.
- `trip.router.ts:133` hardcodes `["Adult","Child","Infant"]` although `constants/pricing.ts:1` exports `PRICING_TIERS`.
- Dead code: `organization-contact.service.ts:158-208` and unreachable tail at `:289-304`.
- `trip.helpers.ts:23-37` — `groupItineraries` unguarded index push; adding a 4th `ItineraryType` crashes reads.
- `trip.helpers.ts:78-93` — `findOrCreateLocation` accepts+requires `address` (router :102, DB column exists) but silently drops it on create.
- `trip.service.ts:381-405` — `upsertPrices` accepts optional price `id`s then deletes/recreates everything, invalidating ids referenced by `booking.participants.priceId`.

### 19. Cookie policy: `sameSite: "none"` widens CSRF surface for query GETs
**File:** `packages/auth/src/index.ts:14-20`

Mutations are protected only incidentally (JSON content-type forces preflight). tRPC queries are plain GETs — no preflight, cookies attached — so third-party pages can fire authenticated reads from victims' browsers. Use `sameSite: "lax"` unless truly cross-site, else add an anti-CSRF token header.

### 20. Trip lifecycle machinery wired but switched off
**Files:** `apps/server/src/index.ts:83-112` (cron commented out); `trip.service.ts:610-640`

`runExpiryCheck` exists, `IN_PROGRESS`/`COMPLETED` exist, scheduler commented out — published trips never auto-archive; mid-statuses unreachable. Finish wiring or delete dead paths. `runExpiryCheck` also loads all published trips unpaginated.

---

## Remediation order

1 (#1 awaits + lint rule) → 3+#4 (membership/RBAC middleware, unlocks #6) → 6 (adopt narrowed ctx) → 2+#5 (IDOR + public leaks) → 8/#9/#10 (booking + error mapping) → 11–14 (consistency/atomicity) → 15–20.
