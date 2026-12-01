# Spec 01: Canvas Dashboard & Application Shell

## Goal

Build the main CoSketch dashboard and application shell, matching the approved visual reference, with modular client-side state management and clean routing.

## Scope

### Included

- Top navigation and responsive application shell.
- Hero section with custom illustration.
- Whiteboard and Document creation cards.
- Recent Work grid containing four initial mock projects.
- Project management actions:
  - Create whiteboard.
  - Create document.
  - Open project.
  - Rename project.
  - Delete project with confirmation.
  - Search projects.
  - View all projects.
- Responsive desktop, tablet and mobile layouts.
- Client-side routes:
  - `/dashboard`
  - `/board/:boardId`
  - `/document/:documentId`
  - `/projects`
  - `/spike`

### Excluded

- Authentication and authorization.
- Backend APIs and database integration.
- Actual Konva whiteboard editing.
- Actual Tiptap document editing.
- CRDT state management on dashboard routes.
- Cloud-based project persistence.

## Functional Requirements

### 1. Dashboard

- Display the application navigation and hero section.
- Provide separate creation options for whiteboards and documents.
- Display recent projects.
- Provide search and project management actions.

### 2. Project Management

- Every project must have a unique ID, name, type and creation metadata.
- Support whiteboard and document project types.
- Newly created projects must appear in the dashboard.
- Renaming must update the displayed project name.
- Deleting must require user confirmation.
- Searching must filter projects by name.
- View All must display the complete project collection.

### 3. State Management

- Use modular client-side state.
- Keep project data separate from UI components.
- Use localStorage for project metadata persistence (if adopted).
- Do not introduce backend dependencies.

### 4. Routing

- `/dashboard`: Main dashboard.
- `/board/:boardId`: Whiteboard editor placeholder.
- `/document/:documentId`: Document editor placeholder.
- `/projects`: All projects view.
- `/spike`: Existing Phase 0 technical experiments.

## Non-Functional Requirements

- Responsive across desktop, tablet and mobile.
- Reusable and maintainable React components.
- Type-safe project data and state.
- Clean separation of routing, UI and state management.
- No unnecessary dependencies.

## Out of Scope

Actual editing functionality, backend persistence, authentication and real-time collaboration.

## Acceptance Criteria

1. `pnpm typecheck`, `pnpm build` and relevant `apps/server` tests pass.
2. Dashboard matches the approved visual reference across desktop, tablet and mobile.
3. Whiteboard and document creation work independently.
4. Open, rename, delete, search and View All work correctly.
5. Project metadata survives refreshes if localStorage persistence is adopted.
6. Direct navigation to supported routes works.
7. Unknown routes display an appropriate fallback.
8. Phase 0 spikes remain intact and accessible at `/spike`.

## Deliverables

- Responsive dashboard.
- Application navigation and routing.
- Reusable project management components.
- Modular client-side project state.
- Functional route placeholders.
- Updated documentation.