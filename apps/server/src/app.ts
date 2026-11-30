import { createServer, type Server as HttpServer } from "node:http";
import express, { type Express } from "express";
import { WebSocketServer } from "ws";
import { API_PREFIX, COLLAB_WS_PATH } from "@cosketch/shared";
import { createHealthRouter } from "./modules/api/health.js";
import { createCollabServer } from "./modules/collab/server.js";

export interface AppServer {
  app: Express;
  httpServer: HttpServer;
  close: () => Promise<void>;
}

export function createAppServer(): AppServer {
  const app = express();
  app.use(express.json());
  app.use(API_PREFIX, createHealthRouter());

  const httpServer = createServer(app);
  const hocuspocus = createCollabServer();
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    const isCollabPath =
      pathname === COLLAB_WS_PATH || pathname.startsWith(`${COLLAB_WS_PATH}/`);

    if (!isCollabPath) {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      hocuspocus.handleConnection(ws, request);
    });
  });

  const close = async (): Promise<void> => {
    await hocuspocus.destroy();
    await new Promise<void>((resolve, reject) => {
      wss.close(() => {
        httpServer.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    });
  };

  return { app, httpServer, close };
}
