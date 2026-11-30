import { API_PREFIX, COLLAB_WS_PATH } from "@cosketch/shared";
import { createAppServer } from "./app.js";

const PORT = Number(process.env.PORT ?? 4000);
const { httpServer, close } = createAppServer();

httpServer.listen(PORT, () => {
  console.log(
    `[cosketch-server] http://localhost:${PORT} (API: ${API_PREFIX}, WS: ${COLLAB_WS_PATH})`,
  );
});

const shutdown = async () => {
  await close();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
