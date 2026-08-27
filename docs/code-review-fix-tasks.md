# Fix Tasks — Code Review 2026-08-26

Source report: [`docs/code-review-2026-08-26.md`](./code-review-2026-08-26.md)

## Workflow (every task, no exceptions)

1. **Recheck** — re-read the cited code and confirm the finding is still present and correctly diagnosed. Write down *why* it's a bug in this file.
2. **Confirm** — discuss with the user; fix only after explicit approval ("this is a real bug, go").
3. **Fix** — implement the single task alone. No drive-by fixes of other findings.
4. **Verify** — `pnpm test:api` + `pnpm check-types` + `pnpm check` (biome). New tests where feasible.
5. **Check the box** — only after the user approves the result.

One task at a time. Never start the next task without user approval.

Verification commands:

```sh
pnpm --filter @ithvir/api test   # or: pnpm test:api
pnpm -r check-types
pnpm check                       # biome
```

---

## Task List

- [x] **T1 — Finding #1: un-awaited `assertTripOwner` (CRITICAL)** ✅ fixed 2026-08-26
  Files: `packages/api/src/services/trip.service.ts:361, 384, 412`
  Add `await` to the three guard calls; enable Biome `noFloatingPromises`; add a regression test proving cross-org delete/upsertPrices/presigned-url are blocked.

  **Outcome (2026-08-26):**
  - Added `await` to all three call sites (`trip.service.ts`). Verified all 20 `assertTripOwner` call sites are now awaited.
  - Regression tests added to `trip.service.test.ts` ("ownership guard is awaited" block): guard rejects → FORBIDDEN and no delete/price-mutation/upload-signing occurs. Proven effective: they fail against pre-fix code (exploit reproduced — presigned URL was still returned with rejecting guard).
  - Biome `noFloatingPromises`: **not enforceable via CLI** in this Biome version — it's a type-domain (`nursery`) rule that only runs inside an editor LSP with type info. Config change attempted and reverted to avoid enabling the whole `types` domain as a side effect. Enforcement = regression tests. Revisit if Biome ships typed CLI linting.
  - Verify: `pnpm test:api` → trip.service suite green (24 tests); remaining 4 failures (`organization-contact.service.test.ts`, `booking.service.concurrency.test.ts`) confirmed pre-existing on clean tree, unrelated. `pnpm -r check-types` green; biome clean on touched files for correctness rules.

- [x] **T2 — Findings #3 + #4: organization middleware — live membership + role (HIGH)** ✅ fixed 2026-08-26
  Files: `packages/api/src/index.ts:30-41`, `packages/auth/src/index.ts:66-79`
  Replace cached `isMember` flag with live `member.findFirst({ userId, organizationId })` inside `organizationProcedure`; throw `FORBIDDEN` (not `UNAUTHORIZED`); attach `ctx.organization = { id, role }`; add `orgAdminProcedure`. Decide fate of `customSession.isMember`.

  **Outcome (2026-08-26):**
  - `organizationProcedure` rewritten: live `prisma.member.findFirst({ userId, organizationId }, select role)`, `FORBIDDEN` on missing org or revoked membership, attaches `ctx.organization = { id, role }`. Error codes corrected from `UNAUTHORIZED` → `FORBIDDEN`.
  - `orgAdminProcedure` added: gates on `owner`/`admin` role, case-insensitive, supports comma-separated multi-role strings (e.g. `"member,admin"`).
  - `customSession.isMember` kept as advisory-only — consumed by web routing UX (`welcome.tsx`, `(protected)/route.tsx`); no longer a security boundary.
  - `packages/api/src/procedures.test.ts` added (6 tests): no-org short-circuit (no DB hit), live-lookup scoping, revoked-member FORBIDDEN, ctx attachment, admin gate block/allow with casing + multi-role coverage.
  - `trip.router.test.ts` + `organization.router.test.ts` updated to mock `prismaMock.member.findFirst` for live membership lookup.
  - Verify: `pnpm test:api` → 78 pass; only the 4 pre-existing failures remain (`organization-contact.service.test.ts`, `booking.service.concurrency.test.ts`). `pnpm -r check-types` green. Biome scoped to touched files: 0 errors. Repo-wide biome failure (85 pre-existing formatting errors) not in scope.

- [x] **T3 — Finding #6: adopt narrowed `ctx.organization.id`, delete all casts (MEDIUM)** ✅ fixed 2026-08-26
  Files: all routers (`trip.router.ts`, `trip-calendar.router.ts`, `trip-program.router.ts`, `booking.router.ts`, `organization.router.ts`)
  Remove every `activeOrganizationId as string`, inline null-checks, `assertOrgId`, pointless `await assertOrgId(...)`. Single extraction pattern only.

  **Outcome (2026-08-26):**
  - Replaced all 30 `ctx.session.session.activeOrganizationId` extractions across 5 routers with `ctx.organization.id` (typed `string`, guaranteed by `organizationProcedure` middleware from T2).
  - Removed `assertOrgId` helper + `TRPCError` import from `trip.router.ts`; removed `getActiveOrganizationId` helper from `organization.router.ts`; removed `TRPCError` import from `booking.router.ts`.
  - Zero new test failures; 78 pass, 4 pre-existing failures remain. `pnpm -r check-types` green. Biome correctness: 0 new errors.

- [ ] **T4 — Finding #2: cross-org IDOR via upsert-by-id (HIGH)**
  Files: `packages/api/src/services/trip.service.ts:328-344, 858-867, 1018-1022`
  Before upsert-with-id: verify existing row belongs to the guarded trip/program/org. Remove `id || "new"` sentinel pattern.

- [ ] **T5 — Finding #5: public endpoints leak all tenants' data (HIGH)**
  Files: `packages/api/src/routers/trip.router.ts:12-14, 41-45`; `trip.service.ts:55-71, 132-150`
  Decide per endpoint: delete / scope to org / published-only filter. Check web app callers before changing contracts (`apps/web` usage of `trip.getAll`, `trip.getByTripId`).

- [ ] **T6 — Finding #7: scope `checkPublishReadiness` by organization (MEDIUM)**
  Files: `trip.router.ts:224-230`; `trip.service.ts:452-493`
  Pass `organizationId`, run `assertTripOwner` inside.

- [ ] **T7 — Finding #8: booking authz into service layer (MEDIUM)**
  Files: `booking.router.ts:109-117`; `booking.service.ts:267-294`
  `updateStatus` takes `organizationId`, verifies on fetched row inside tx; drop router pre-fetch.

- [x] **T8 — Finding #9: booking create gates (MEDIUM)** ✅ fixed 2026-08-27
  Files: `booking.service.ts:134-146`
  Block DRAFT/ARCHIVED trips (NOT_FOUND) and FULL calendars (PRECONDITION_FAILED).

  **Outcome (2026-08-27):**
  - Added trip-status gate: DRAFT/ARCHIVED trips → `NOT_FOUND` (before existing CANCELLED check).
  - Added FULL calendar gate: `CalendarStatus.FULL` → `PRECONDITION_FAILED`.
  - Gate order: not-found → draft/archived → full → cancelled → past-start.
  - Verify: `pnpm test:api` — 79 pass, 4 pre-existing failures unchanged. `pnpm -r check-types` green. Biome correctness clean on touched file.

- [ ] **T9 — Finding #10: centralized Prisma→tRPC error mapping (MEDIUM)**
  Files: `trip.service.ts:173-191, 199-210`; new shared mapper
  `mapPrismaError` with P2025→NOT_FOUND, P2002→CONFLICT, cause chaining; refactor `update`/`createByTitle` to use it; align with `archive`'s existing correct handling.

- [ ] **T10 — Finding #11: atomicity fixes (MEDIUM)**
  Files: `trip.service.ts:364-377, 495-527`; `organization-contact.service.ts:53-72`
  Transactions around delete+shift and publish flow; handle order-collision P2002 via T9 mapper; DB constraint or retry for single-value contacts.

- [ ] **T11 — Finding #12: upload/media input validation (MEDIUM)**
  Files: `trip.router.ts:176-180, 196-204`
  Content-type allowlist for presigned URLs; URL validation (scheme + storage host) for `upsertMedias`.

- [ ] **T12 — Finding #13: timezone-safe time combination (MEDIUM)**
  File: `trip.service.ts:667-672`
  Decide canonical TZ (likely UTC), use `setUTCHours`; audit DST math in calendar endingDate.

- [ ] **T13 — Finding #14: numberOfDays ↔ calendars consistency (MEDIUM)**
  File: `trip.service.ts:194-211`
  Forbid change when calendars exist, or recompute affected calendars in-tx.

- [ ] **T14 — Finding #15: preview token hardening (MEDIUM)**
  File: `trip.service.ts:902-936`
  Persisted tokens or signed HMAC tokens; generation rate-limit/cap; eviction strategy.

- [ ] **T15 — Finding #16: logging hygiene (LOW)**
  Files: `packages/api/src/index.ts:15`; `trip.helpers.ts:50-75`
  Remove PII console.log from middleware; route helper logs through structured logger or drop.

- [ ] **T16 — Finding #17: generic ownership guard (LOW)**
  Files: `trip.service.ts` (5 sites), `organization-contact.service.ts` (2 sites)
  Extract one `assertOwned(loader, organizationId)` helper; uniform NOT_FOUND for cross-tenant misses. Supersedes ad-hoc checks added in T4 if timing allows.

- [ ] **T17 — Finding #18: layering/duplication cleanup (LOW)**
  Files: `organization.router.ts`, `trip.service.ts`, `trip.router.ts`, `trip.helpers.ts`, `organization-contact.service.ts`
  Move getPublicProfile into service; extract `withAvailability` + shared include; `z.coerce.date()` unification; use `PRICING_TIERS` constant; delete dead code blocks; guard `groupItineraries`; persist `address` in `findOrCreateLocation`; resolve `upsertPrices` id semantics.

- [ ] **T18 — Finding #19: cookie sameSite policy (LOW)**
  File: `packages/auth/src/index.ts:14-20`
  Confirm deployment topology; switch to `lax` if same-site, else document + add CSRF header check.

- [ ] **T19 — Finding #20: trip lifecycle cron (LOW)**
  Files: `apps/server/src/index.ts:83-112`; `trip.service.ts:610-640`
  Decide: wire the scheduler or delete dead code; paginate `runExpiryCheck`.

---

## Status Log

| Date | Task | Outcome |
| ---- | ---- | ------- |
| 2026-08-26 | T1 | Added `await` to 3 `assertTripOwner` call sites + regression tests proving cross-org delete/price-mutation/upload-signing blocked. |
| 2026-08-26 | T2 | Rewrote `organizationProcedure` with live `prisma.member.findFirst`, `FORBIDDEN` errors, `ctx.organization = { id, role }`, `orgAdminProcedure`, dedicated test file. |
| 2026-08-26 | T3 | Replaced 30 `activeOrganizationId` extractions across 5 routers with `ctx.organization.id`; removed `assertOrgId`, `getActiveOrganizationId` helpers + dead `TRPCError` imports. |
| 2026-08-27 | T8 | Added DRAFT/ARCHIVED trip gate (NOT_FOUND) and FULL calendar gate (PRECONDITION_FAILED) to `BookingService.create`. |
