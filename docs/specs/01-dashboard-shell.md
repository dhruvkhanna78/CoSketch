# Spec 01: Canvas Dashboard & Application Shell

## Goal
Build the main CoSketch dashboard and application shell matching the visual reference, backed by modular local state and clean client-side routing.

## Scope
- **Included:** Top navigation, Hero section with custom illustration, Whiteboard & Document creation cards, Recent Work grid (4 initial mock projects), project actions (create, open, rename, delete with confirmation, search, view all), responsive layouts, and route placeholders (`/dashboard`, `/board/:boardId`, `/document/:documentId`, `/projects`, `/spike`).
- **Excluded:** Authentication, backend APIs, database persistence, actual Konva board editing, actual Tiptap document editing, and CRDT state on dashboard routes.

## Done When
1. `pnpm typecheck`, `pnpm build`, and `apps/server` tests pass.
2. `/dashboard` renders the layout, typography, colors, creation cards, and 4 mock projects faithfully across desktop, tablet, and mobile.
3. Creating, opening, renaming, deleting (with confirmation), searching, and viewing all projects all work cleanly.
4. Phase 0 spikes remain intact and accessible at `/spike`.
