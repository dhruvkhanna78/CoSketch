# Spec 03: Document Editor

## Goal

Build a document editor inside CoSketch using React and Tiptap.

Users should be able to create, open and edit rich-text documents. The
editor should fit into the existing CoSketch workspace and be structured
so real-time collaboration can be added later.

## Scope

### Included

-   Document editor layout.
-   Create and edit documents.
-   Edit the document title.
-   Basic rich-text formatting.
-   Headings, paragraphs and lists.
-   Links and blockquotes.
-   Keyboard shortcuts.
-   Undo and redo.
-   Local editor state.
-   Basic document navigation.
-   Basic save-status feedback.

### Excluded

-   Real-time collaboration.
-   Yjs and Hocuspocus integration.
-   User authentication and permissions.
-   Database persistence.
-   Comments and cursor presence.
-   Advanced media embedding.
-   Import and export.
-   Advanced page layout or Google Docs-style pagination.

## Functional Requirements

### 1. Editor Layout

The editor should contain:

-   A top bar with the document title and navigation controls.
-   A formatting toolbar.
-   A main document editing area.
-   Clear feedback for the current formatting state.

The layout should be simple and keep the writing area easy to use.

### 2. Document Management

Users should be able to:

-   Create a document.
-   Open an existing document.
-   Rename a document.
-   Return to the relevant project or workspace.

The exact document location in the CoSketch project structure will be
confirmed before implementation.

### 3. Text Editing

Users should be able to:

-   Add and edit text.
-   Use headings and paragraphs.
-   Apply bold, italic, underline and strikethrough.
-   Create bullet and numbered lists.
-   Add links and blockquotes.
-   Undo and redo editing actions.

### 4. Editor State

-   Keep document content in a structured format.
-   Keep editor logic separate from surrounding application UI.
-   Track whether the document has unsaved changes.
-   Keep the content model suitable for future Yjs integration.

### 5. Keyboard Shortcuts

Support common editing shortcuts where appropriate:

-   Ctrl/Cmd + B: Bold.
-   Ctrl/Cmd + I: Italic.
-   Ctrl/Cmd + U: Underline.
-   Ctrl/Cmd + Z: Undo.
-   Ctrl/Cmd + Shift + Z: Redo.

Shortcuts should not interfere with normal text input.

## Non-Functional Requirements

-   Modular and reusable components.
-   Type-safe implementation.
-   Smooth and responsive editing.
-   Clear separation between editor UI and document state.
-   Structured content that can support future collaboration.

## Technical Considerations

-   React + TypeScript.
-   Tiptap for rich-text editing.
-   Store document content as Tiptap JSON.
-   Keep the editor independent of the future backend and collaboration
    layer.

## Acceptance Criteria

1.  Users can create and open a document.
2.  Users can edit the document title.
3.  Basic text formatting works.
4.  Headings, lists, links and blockquotes work.
5.  Undo and redo work correctly.
6.  Keyboard shortcuts work without disrupting text input.
7.  Document content is maintained in local editor state.
8.  The editor is separate from the surrounding application UI.
9.  The existing dashboard and whiteboard continue to work.
10. `pnpm typecheck`, `pnpm build` and relevant tests pass.

## Deliverables

-   Functional document editor.
-   Rich-text formatting toolbar.
-   Document title and navigation controls.
-   Local document state.
-   Reusable editor components.
-   Short technical notes explaining the editor structure and content
    format.

## Future Integration

The editor should be designed so it can later support:

-   Yjs for shared document state.
-   Hocuspocus for real-time synchronization.
-   PostgreSQL for document persistence.
-   Embedding or linking documents with whiteboards.
