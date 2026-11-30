import { useEffect, useRef, useState } from "react";
import { HocuspocusProvider } from "@hocuspocus/provider";
import * as Y from "yjs";
import { COLLAB_WS_PATH } from "@cosketch/shared";

export function CollabSyncSpike() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"connecting" | "connected" | "disconnected">("connecting");
  const [synced, setSynced] = useState(false);

  const ydocRef = useRef<Y.Doc | null>(null);

  useEffect(() => {
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;
    const yText = ydoc.getText("phase0-notes");

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const provider = new HocuspocusProvider({
      url: `${wsProtocol}//${window.location.host}${COLLAB_WS_PATH}`,
      name: "phase0-browser-spike",
      document: ydoc,
      onStatus: ({ status: nextStatus }) => setStatus(nextStatus),
      onSynced: ({ state }) => setSynced(state),
    });

    const updateFromYjs = () => {
      setText(yText.toString());
    };
    yText.observe(updateFromYjs);
    updateFromYjs();

    return () => {
      yText.unobserve(updateFromYjs);
      provider.destroy();
      ydoc.destroy();
      ydocRef.current = null;
    };
  }, []);

  const handleChange = (nextValue: string) => {
    setText(nextValue);
    const ydoc = ydocRef.current;
    if (!ydoc) return;
    const yText = ydoc.getText("phase0-notes");
    ydoc.transact(() => {
      yText.delete(0, yText.length);
      yText.insert(0, nextValue);
    });
  };

  return (
    <div style={{ maxWidth: "760px", margin: "32px auto", padding: "0 16px" }}>
      <h2 style={{ marginTop: 0 }}>Yjs + Hocuspocus Two-Tab Sync Spike</h2>
      <p style={{ color: "#475569" }}>
        Open this page in <strong>two browser tabs</strong> and type below. Changes sync live
        through <code>{COLLAB_WS_PATH}</code>.
      </p>
      <div style={{ marginBottom: "12px", fontSize: "14px", color: "#334155" }}>
        Connection: <strong>{status}</strong> · Synced: <strong>{synced ? "yes" : "no"}</strong>
      </div>
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Type here in Tab 1 and watch Tab 2 update..."
        rows={12}
        style={{
          width: "100%",
          boxSizing: "border-box",
          padding: "12px",
          fontSize: "15px",
          borderRadius: "8px",
          border: "1px solid #cbd5e1",
          background: "#fff",
        }}
      />
    </div>
  );
}
