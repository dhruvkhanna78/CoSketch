# CoSketch

**A real-time collaborative workspace for whiteboards and documents.**

CoSketch brings visual brainstorming and document editing into a single
workspace. Users can create projects, work on an interactive whiteboard,
and create documents as part of their project workflow.

## Overview

CoSketch is designed to make collaboration easier by keeping two common
ways of working --- visual thinking and written documentation ---
together in one application.

The project is being developed in phases, with the whiteboard and
document editor implemented as separate parts of the workspace.

## Features

### Workspace and projects

-   Dashboard for accessing projects.
-   Dedicated project/workspace pages.
-   Separate areas for whiteboards and documents.

### Collaborative whiteboard

-   Interactive canvas built around a Konva-based rendering approach.
-   Add and work with canvas shapes.
-   Select, move, resize, and remove shapes.
-   Eraser support.
-   Shape data is represented as objects with unique IDs and maintained
    in React state.

### Document editor

-   Rich-text document editing using the Tiptap editor.
-   Document editing is integrated into the project workspace.

> CoSketch is under active development. The feature list describes the
> implemented project scope to date; real-time multi-user
> synchronization and other production capabilities should only be
> considered available when they are enabled in the current build.

## Tech Stack

  Area                   Technology
  ---------------------- ------------
  Frontend               React
  Language               TypeScript
  Build tooling          Vite
  Styling                CSS
  Whiteboard rendering   Konva
  Rich-text editor       Tiptap

The repository is organized as a monorepo. The web application lives
under `apps/web`.

## Project Structure

``` text
cosketch/
├── apps/
│   └── web/
│       └── src/
│           ├── features/
│           │   └── workspace/
│           │       └── components/
│           │           └── whiteboard/
│           │               ├── AppearancePanel.tsx
│           │               ├── types.ts
│           │               ├── useWhiteboard.ts
│           │               ├── utils.ts
│           │               ├── WhiteboardCanvas.tsx
│           │               ├── WhiteboardEditor.css
│           │               ├── WhiteboardEditor.tsx
│           │               └── WhiteboardToolbar.tsx
│           └── ...
├── ...
└── README.md
```

The structure above highlights the whiteboard feature; other application
files and packages are omitted for brevity.

## Getting Started

### Prerequisites

-   Node.js
-   npm

### Installation

Clone the repository:

``` bash
git clone <repository-url>
cd cosketch
```

Install dependencies using the package manager and workspace setup
defined by the repository.

### Run the application

From the appropriate application/workspace directory, use the
development script defined in its `package.json`:

``` bash
npm run dev
```

> Exact scripts and environment variables may differ by package. Check
> the relevant `package.json` and environment example files in the
> repository before running the app.

## Development Roadmap

CoSketch is being developed incrementally.

-   [x] Project foundation and workspace structure
-   [x] Interactive whiteboard
-   [x] Document editor
-   [ ] Connect and improve the whiteboard/document workflow
-   [ ] Additional collaboration and reliability improvements
-   [ ] Testing, performance optimization, and deployment readiness

## Current Status

The whiteboard phase (Phase 2) and document editor phase (Phase 3) have
been completed. Work can continue with the next integration and
refinement phase.

## Contributing

Contributions and suggestions are welcome. For significant changes,
create a separate branch and open a pull request for review.

## License

No license has been specified yet.
