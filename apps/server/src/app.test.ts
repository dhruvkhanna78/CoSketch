import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { HocuspocusProvider, HocuspocusProviderWebsocket } from "@hocuspocus/provider";
import WebSocket from "ws";
import * as Y from "yjs";
import { API_PREFIX, COLLAB_WS_PATH, type HealthResponse } from "@cosketch/shared";
import { createAppServer, type AppServer } from "./app.js";

async function startTestServer(): Promise<{ server: AppServer; port: number }> {
  const server = createAppServer();
  await new Promise<void>((resolve) => {
    server.httpServer.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.httpServer.address() as AddressInfo;
  return { server, port: address.port };
}

describe("Phase 0 single-process Express + Hocuspocus server", () => {
  let activeServer: AppServer | undefined;

  afterEach(async () => {
    if (activeServer) {
      await activeServer.close();
      activeServer = undefined;
    }
  });

  it("serves /api/health and syncs a Y.Doc across two clients over /collab", async () => {
    const { server, port } = await startTestServer();
    activeServer = server;

    const healthRes = await fetch(`http://127.0.0.1:${port}${API_PREFIX}/health`);
    expect(healthRes.status).toBe(200);
    const body = (await healthRes.json()) as HealthResponse;
    expect(body.status).toBe("ok");

    const docA = new Y.Doc();
    const docB = new Y.Doc();
    const wsUrl = `ws://127.0.0.1:${port}${COLLAB_WS_PATH}`;

    const socketA = new HocuspocusProviderWebsocket({
      url: wsUrl,
      WebSocketPolyfill: WebSocket,
    });
    const socketB = new HocuspocusProviderWebsocket({
      url: wsUrl,
      WebSocketPolyfill: WebSocket,
    });

    const providerA = new HocuspocusProvider({
      websocketProvider: socketA,
      name: "phase0-smoke-room",
      document: docA,
    });

    const providerB = new HocuspocusProvider({
      websocketProvider: socketB,
      name: "phase0-smoke-room",
      document: docB,
    });

    try {
      await Promise.all([
        new Promise<void>((resolve) => {
          if (providerA.isSynced) resolve();
          else providerA.on("synced", () => resolve());
        }),
        new Promise<void>((resolve) => {
          if (providerB.isSynced) resolve();
          else providerB.on("synced", () => resolve());
        }),
      ]);

      docA.getText("notes").insert(0, "hello from client A");

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Timed out waiting for Y.Doc sync")),
          3000,
        );
        const check = () => {
          if (docB.getText("notes").toString() === "hello from client A") {
            clearTimeout(timeout);
            resolve();
          }
        };
        check();
        docB.getText("notes").observe(check);
      });

      expect(docB.getText("notes").toString()).toBe("hello from client A");
    } finally {
      providerA.destroy();
      providerB.destroy();
      socketA.destroy();
      socketB.destroy();
      docA.destroy();
      docB.destroy();
    }
  });
});
