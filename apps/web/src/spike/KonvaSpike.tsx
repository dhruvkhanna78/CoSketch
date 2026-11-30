import { useEffect, useRef, useState } from "react";
import Konva from "konva";

interface PreviewCard {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  excerpt: string;
}

const SHAPE_COUNT = 2000;
const STROKE_COUNT = 500;

const PREVIEW_CARDS: PreviewCard[] = Array.from({ length: 10 }, (_, idx) => ({
  id: idx + 1,
  x: (idx % 5) * 340 + 80,
  y: Math.floor(idx / 5) * 260 + 80,
  width: 260,
  height: 150,
  title: `Document Preview #${idx + 1}`,
  excerpt: "Double-click opens the dedicated Tiptap editor in Phase 4.",
}));

export function KonvaSpike() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [fps, setFps] = useState(0);
  const [zoomPct, setZoomPct] = useState(100);

  useEffect(() => {
    const container = containerRef.current;
    const overlay = overlayRef.current;
    if (!container || !overlay) return;

    const stage = new Konva.Stage({
      container,
      width: container.clientWidth,
      height: container.clientHeight,
      draggable: true,
    });

    const layer = new Konva.Layer({ listening: false });
    stage.add(layer);

    const colors = ["#93c5fd", "#fca5a5", "#fcd34d", "#86efac", "#c4b5fd"];

    for (let i = 0; i < SHAPE_COUNT; i++) {
      const col = i % 50;
      const row = Math.floor(i / 50);
      layer.add(
        new Konva.Rect({
          x: col * 60,
          y: row * 60,
          width: 44,
          height: 36,
          cornerRadius: 4,
          fill: colors[i % colors.length],
          stroke: "#334155",
          strokeWidth: 1,
          perfectDrawEnabled: false,
        }),
      );
    }

    for (let s = 0; s < STROKE_COUNT; s++) {
      const baseX = (s % 25) * 120;
      const baseY = Math.floor(s / 25) * 120;
      layer.add(
        new Konva.Line({
          points: [
            baseX,
            baseY,
            baseX + 25,
            baseY + 18,
            baseX + 55,
            baseY + 8,
            baseX + 85,
            baseY + 34,
          ],
          stroke: "#0f172a",
          strokeWidth: 2,
          tension: 0.4,
          lineCap: "round",
          perfectDrawEnabled: false,
        }),
      );
    }

    // Konva alignment outlines matching the HTML overlay preview cards
    for (const card of PREVIEW_CARDS) {
      layer.add(
        new Konva.Rect({
          x: card.x,
          y: card.y,
          width: card.width,
          height: card.height,
          stroke: "#2563eb",
          strokeWidth: 3,
          cornerRadius: 8,
          perfectDrawEnabled: false,
        }),
      );
    }

    layer.batchDraw();

    const syncOverlay = () => {
      const scale = stage.scaleX();
      overlay.style.transform = `translate3d(${stage.x()}px, ${stage.y()}px, 0) scale(${scale})`;
      setZoomPct(Math.round(scale * 100));
    };

    syncOverlay();
    stage.on("dragmove", syncOverlay);

    stage.on("wheel", (e) => {
      e.evt.preventDefault();
      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scaleBy = 1.08;
      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const nextScale = Math.min(4, Math.max(0.15, direction > 0 ? oldScale * scaleBy : oldScale / scaleBy));

      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      stage.scale({ x: nextScale, y: nextScale });
      stage.position({
        x: pointer.x - mousePointTo.x * nextScale,
        y: pointer.y - mousePointTo.y * nextScale,
      });
      stage.batchDraw();
      syncOverlay();
    });

    const handleResize = () => {
      stage.width(container.clientWidth);
      stage.height(container.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    let frames = 0;
    let lastTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      frames += 1;
      if (now - lastTime >= 500) {
        setFps(Math.round((frames * 1000) / (now - lastTime)));
        frames = 0;
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      stage.destroy();
    };
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          zIndex: 10,
          padding: "8px 12px",
          borderRadius: "8px",
          background: "rgba(15, 23, 42, 0.88)",
          color: "#f8fafc",
          fontSize: "13px",
          pointerEvents: "none",
        }}
      >
        <strong>Konva Spike:</strong> {SHAPE_COUNT} shapes + {STROKE_COUNT} strokes +{" "}
        {PREVIEW_CARDS.length} HTML cards · <strong>{fps} FPS</strong> · Zoom: {zoomPct}% (Drag to
        pan, wheel to zoom)
      </div>

      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      <div
        ref={overlayRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transformOrigin: "0 0",
          pointerEvents: "none",
          willChange: "transform",
        }}
      >
        {PREVIEW_CARDS.map((card) => (
          <div
            key={card.id}
            style={{
              position: "absolute",
              left: card.x,
              top: card.y,
              width: card.width,
              height: card.height,
              boxSizing: "border-box",
              padding: "12px",
              borderRadius: "8px",
              background: "rgba(255, 255, 255, 0.94)",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: "14px", color: "#0f172a" }}>{card.title}</div>
            <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#475569" }}>{card.excerpt}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
