# Spec 00: Project Setup & Technical Spike

## Goal
Set up the basic project folders and test two core things before building real features:
1. Live sync between two browser tabs using Yjs + Hocuspocus.
2. Smooth zooming and panning in Konva.js with many shapes on screen.

## Out of Scope (Not Now)
- No database (PostgreSQL/Prisma) yet
- No login or permissions yet
- No full whiteboard tools or Tiptap editor yet

## Done When
1. `apps/server` runs Express (`GET /api/health`) and Hocuspocus (`WS /collab`) on one server.
2. Opening two browser tabs in `apps/web` syncs typed text live between them.
3. The Konva test canvas renders 2,000+ shapes and 10 preview cards while zooming/panning smoothly.
