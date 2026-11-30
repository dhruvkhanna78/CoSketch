import { useEffect, useState } from "react";
import { API_PREFIX, type HealthResponse } from "@cosketch/shared";
import { CollabSyncSpike } from "./spike/CollabSyncSpike";
import { KonvaSpike } from "./spike/KonvaSpike";

type SpikeTab = "sync" | "konva";

export function App() {
  const [tab, setTab] = useState<SpikeTab>("sync");
  const [health, setHealth] = useState<string>("checking...");

  useEffect(() => {
    let active = true;
    fetch(`${API_PREFIX}/health`)
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => {
        if (active) setHealth(`${data.status} (${data.service})`);
      })
      .catch(() => {
        if (active) setHealth("offline (start apps/server)");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          background: "#0f172a",
          color: "#f8fafc",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <strong>CoSketch · Phase 0 Spike</strong>
          <button
            type="button"
            onClick={() => setTab("sync")}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              background: tab === "sync" ? "#3b82f6" : "#334155",
              color: "#fff",
            }}
          >
            1. Two-Tab Sync Test
          </button>
          <button
            type="button"
            onClick={() => setTab("konva")}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              background: tab === "konva" ? "#3b82f6" : "#334155",
              color: "#fff",
            }}
          >
            2. Konva Speed Test
          </button>
        </div>
        <span style={{ fontSize: "13px", color: "#cbd5e1" }}>API Health: {health}</span>
      </header>

      <main style={{ flex: 1, minHeight: 0 }}>
        {tab === "sync" ? <CollabSyncSpike /> : <KonvaSpike />}
      </main>
    </div>
  );
}
