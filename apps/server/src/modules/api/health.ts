import { Router } from "express";
import type { HealthResponse } from "@cosketch/shared";

export function createHealthRouter(): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    const payload: HealthResponse = {
      status: "ok",
      service: "cosketch-server",
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  return router;
}

