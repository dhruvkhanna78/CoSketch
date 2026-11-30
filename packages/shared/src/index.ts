export const API_PREFIX = "/api";
export const COLLAB_WS_PATH = "/collab";

export interface HealthResponse {
  status: "ok";
  service: "cosketch-server";
  timestamp: string;
}
