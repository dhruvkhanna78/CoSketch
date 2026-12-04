# Spec 00: Project Setup & Technical Spikes

## Goal

Set up the basic project structure and validate two critical technical assumptions before building actual product features:

1. Real-time synchronization between two browser tabs using Yjs + Hocuspocus.
2. Smooth zooming and panning in Konva.js with a large number of shapes.

## Out of Scope

- No PostgreSQL or Prisma integration.
- No authentication or authorization.
- No complete whiteboard tools.
- No Tiptap document editor.
- No production-grade persistence.

## Spike 1: Real-time Collaboration

**Objective:** Validate that Yjs and Hocuspocus can synchronize shared document state between multiple clients.

**Requirements:**
- Run Express and Hocuspocus on the same server.
- Expose `GET /api/health`.
- Expose the WebSocket endpoint at `/collab`.
- Connect two browser tabs to the same document.
- Synchronize text changes in both directions.
- Verify simultaneous edits and reconnection behaviour.

## Spike 2: Konva Performance

**Objective:** Evaluate Konva's rendering and interaction performance with a large number of canvas objects.

**Requirements:**
- Render at least 2,000 shapes.
- Render 10 preview cards.
- Support zooming and panning.
- Zoom relative to the pointer position.
- Evaluate interaction responsiveness under the agreed test conditions.

## Done When

1. `apps/server` successfully runs Express (`GET /api/health`) and Hocuspocus (`WS /collab`) on one server.
2. Two browser tabs connected to the same Yjs document synchronize text changes in both directions.
3. Simultaneous edits and basic reconnection behaviour are tested.
4. The Konva test canvas renders 2,000+ shapes and 10 preview cards.
5. Zooming and panning remain responsive under the agreed performance test conditions.

## Deliverables

- Working monorepo structure.
- Minimal real-time collaboration proof of concept.
- Konva performance test.
- Findings and technical decisions documented for future implementation.