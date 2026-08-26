<!-- intent-skills:start -->
## Skill Loading

Before editing files for a substantial task:
- Run `pnpm dlx @tanstack/intent@latest list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm dlx @tanstack/intent@latest load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# AI Agent Instructions

## Code Review Tracker (2026-08-26)

- Full report: `docs/code-review-2026-08-26.md`
- Fix tasks + workflow: `docs/code-review-fix-tasks.md` (source of truth for progress; check boxes only after user approval)
- Protocol: one task at a time — recheck → confirm with user → fix alone → verify (`pnpm test:api`, `pnpm -r check-types`, `pnpm check`) → check box. Never start the next task without explicit approval.

## Package Manager

This repository uses pnpm as the ONLY package manager.
