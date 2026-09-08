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

## Package Manager

This repository uses pnpm as the ONLY package manager.

# React Architecture Rules

## Component placement

Before creating a new component, **ask where it should be created** unless its ownership and location are obvious.

Use the narrowest appropriate scope:

- `components/ui/` — generic UI primitives
- `components/<area>/` — shared application components
- `routes/**/-components/` — route/page-specific components
- `features/<feature>/components/` — feature-specific components
- `entities/<entity>/components/` — shared domain/entity components
- Colocate small/private components with their parent when appropriate.

Do not promote components to a broader scope merely because they could be reused.

## TanStack Router

Only directories/files inside the `routes/` tree that are not routes must use the `-` prefix.

Examples:

- `routes/dashboard/-components/`
- `routes/dashboard/-hooks/`
- `routes/dashboard/-utils/`

The `-` prefix is **not required** outside `routes/`.
