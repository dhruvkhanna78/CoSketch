# Spec 02: Whiteboard Editor & Canvas Engine

## Goal

Build the core CoSketch whiteboard editor using React and Konva.js.

Users should be able to create, view, manipulate and organize objects on an infinite-feeling canvas through an intuitive interface.

The editor should have a modular architecture that supports future integration of real-time collaboration using Yjs and Hocuspocus.

## Scope

### Included

- Whiteboard editor application shell.
- Infinite-feeling canvas with pan and zoom.
- Object rendering and management.
- Selection and multi-selection.
- Object manipulation.
- Basic drawing tools.
- Shape creation.
- Text objects.
- Keyboard shortcuts.
- Undo and redo.
- Local editor state.
- Responsive editor layout.
- Board navigation and basic controls.

### Excluded

- Real-time collaboration.
- Yjs document synchronization.
- Hocuspocus integration with the editor.
- User authentication and permissions.
- PostgreSQL/Prisma persistence.
- Tiptap document editor.
- Comments and cursor presence.
- Advanced document embedding.
- Export and import functionality.

## Functional Requirements

### 1. Editor Layout

The editor should contain:

- Top toolbar with board name and common actions.
- Left-side vertical toolbar containing editing tools.
- Main canvas workspace.
- Bottom or floating controls for zoom and canvas navigation.
- Clear visual feedback for selected tools and objects.

The interface should prioritize canvas space and avoid unnecessary visual clutter.

### 2. Canvas Navigation

Users should be able to:

- Pan across the canvas.
- Zoom in and out.
- Zoom relative to the mouse pointer.
- Reset zoom.
- Fit all existing objects into the viewport.
- Navigate smoothly across a large workspace.

The canvas should feel infinite even though its rendering viewport is bounded by the application window.

### 3. Object Creation

Users should be able to create:

- Rectangles.
- Circles and ellipses.
- Lines and arrows.
- Freehand drawings.
- Text objects.

Each object should have a unique ID and maintain its own properties.

### 4. Object Selection & Manipulation

Users should be able to:

- Select individual objects.
- Select multiple objects.
- Move objects.
- Resize objects.
- Rotate objects.
- Delete selected objects.
- Duplicate objects.
- Drag objects using intuitive interactions.
- traverse on the canvas using minimap

Selection should provide visible handles or outlines.

### 5. Object Properties

Support basic properties:

- Fill color.
- Stroke color.
- Stroke width.
- Opacity.
- Text content and basic text styling.
- Position and dimensions.

A contextual toolbar should display relevant properties for the selected object.

### 6. Keyboard Shortcuts

Support common shortcuts:

- Delete / Backspace: Delete selected objects.
- Ctrl/Cmd + Z: Undo.
- Ctrl/Cmd + Shift + Z: Redo.
- Ctrl/Cmd + C: Copy.
- Ctrl/Cmd + V: Paste.
- Ctrl/Cmd + D: Duplicate.
- Escape: Clear selection.

### 7. State Management

- Maintain canvas objects in a centralized editor state.
- Keep canvas rendering separate from application UI.
- Use a structured object model.
- Support undo and redo through a history mechanism.
- Keep editor state independent of React component rendering details.
- Design state management so it can later integrate with Yjs.

### 8. Board Lifecycle

- Open a board using its board ID.
- Display the board name.
- Rename the board.
- Provide a way to return to the dashboard.

Board content persistence is not required in this phase.

## Non-Functional Requirements

- Smooth pan and zoom interactions.
- Responsive canvas rendering.
- Modular and reusable components.
- Type-safe canvas object models.
- Separation of UI, state management and rendering.
- Efficient rendering of multiple objects.
- Architecture that supports future CRDT integration.

## Technical Considerations

- React + TypeScript for the application.
- Konva.js / React-Konva for canvas rendering.
- A centralized state management solution for editor state.
- A structured object model independent of Konva nodes.
- A command-based approach for editor operations and history, where appropriate.

## Acceptance Criteria

1. Opening `/board/:boardId` displays the whiteboard editor.
2. Users can pan and zoom smoothly.
3. Zooming works relative to the pointer position.
4. Users can create all supported object types.
5. Objects can be selected, moved, resized and rotated.
6. Multiple objects can be selected and manipulated.
7. Object properties can be modified.
8. Delete, duplicate, copy and paste work correctly.
9. Undo and redo restore previous editor states correctly.
10. Keyboard shortcuts work without interfering with text input.
11. Editor state is independent of Konva rendering internals.
12. The existing dashboard and Phase 0 spikes remain functional.
13. `pnpm typecheck`, `pnpm build` and relevant tests pass.

## Deliverables

- Functional whiteboard editor.
- Canvas rendering engine.
- Object creation and manipulation tools.
- Centralized editor state.
- Undo/redo history system.
- Reusable toolbar and contextual property controls.
- Technical documentation for editor architecture and data flow.

## Future Integration

The editor architecture must allow future integration of:

- Yjs for CRDT-based shared document state.
- Hocuspocus for WebSocket-based synchronization.
- PostgreSQL for persistent board metadata.
- Tiptap for document editing and embedding.