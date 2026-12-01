import { useEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Line as KonvaLine } from "react-konva";
import { CanvasShape, CanvasPosition, ViewState, MIN_SCALE, MAX_SCALE } from "./types";

interface Props {
    view: ViewState;
    setView: React.Dispatch<React.SetStateAction<ViewState>>;
    shapes: CanvasShape[];
    setShapes: React.Dispatch<React.SetStateAction<CanvasShape[]>>;
    tool: string;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    isFillTransparent: boolean;
}

export function WhiteboardCanvas({ view, setView, shapes, setShapes, tool, fillColor, strokeColor, strokeWidth, isFillTransparent }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
    const isDrawingRef = useRef(false);
    const startPointRef = useRef<CanvasPosition | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            setCanvasSize({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const zoomAtPoint = (nextScale: number, point: CanvasPosition) => {
        setView((v) => {
            const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
            const wx = (point.x - v.x) / v.scale;
            const wy = (point.y - v.y) / v.scale;
            return { scale: s, x: point.x - wx * s, y: point.y - wy * s };
        });
    };

    const handleWheel = (event: any) => {
        event.evt.preventDefault();
        const stage = event.target.getStage();
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        if (event.evt.ctrlKey) {
            const zoomFactor = Math.pow(1.0015, -event.evt.deltaY);
            zoomAtPoint(view.scale * zoomFactor, pointer);
            return;
        }
        if (event.evt.shiftKey) {
            setView((v) => ({ ...v, x: v.x - (event.evt.deltaX || event.evt.deltaY) }));
            return;
        }
        setView((v) => ({ ...v, y: v.y - event.evt.deltaY }));
    };

    const toWorld = (p: CanvasPosition): CanvasPosition => ({
        x: (p.x - view.x) / view.scale,
        y: (p.y - view.y) / view.scale,
    });

    const handleMouseDown = (event: any) => {
        if (!["rectangle", "circle", "ellipse", "line"].includes(tool)) return;
        const stage = event.target.getStage();
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        isDrawingRef.current = true;
        startPointRef.current = world;

        if (tool === "rectangle") {
            setDraftShape({ id: crypto.randomUUID(), type: "rectangle", x: world.x, y: world.y, width: 0, height: 0, fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth });
        } else if (tool === "line") {
            setDraftShape({ id: crypto.randomUUID(), type: "line", points: [world.x, world.y, world.x, world.y], stroke: strokeColor, strokeWidth });
        } else if (tool === "ellipse") {
            setDraftShape({ id: crypto.randomUUID(), type: "ellipse", x: world.x, y: world.y, radiusX: 0, radiusY: 0, fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth });
        } else {
            setDraftShape({ id: crypto.randomUUID(), type: "circle", x: world.x, y: world.y, radius: 0, fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth });
        }
    };

    const handleMouseMove = (event: any) => {
        if (!isDrawingRef.current || !startPointRef.current) return;
        const stage = event.target.getStage();
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        const start = startPointRef.current;

        setDraftShape((prev) => {
            if (!prev) return prev;
            if (prev.type === "rectangle") return { ...prev, x: Math.min(start.x, world.x), y: Math.min(start.y, world.y), width: Math.abs(world.x - start.x), height: Math.abs(world.y - start.y) };
            if (prev.type === "circle") return { ...prev, x: start.x, y: start.y, radius: Math.hypot(world.x - start.x, world.y - start.y) * 0.7 };
            if (prev.type === "ellipse") return { ...prev, x: (start.x + world.x) / 2, y: (start.y + world.y) / 2, radiusX: Math.abs(world.x - start.x) / 2, radiusY: Math.abs(world.y - start.y) / 2 };
            return { ...prev, points: [start.x, start.y, world.x, world.y] };
        });
    };

    const handleMouseUp = () => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        startPointRef.current = null;

        setDraftShape((prev) => {
            if (prev) {
                let isValid = false;
                if (prev.type === "rectangle") isValid = prev.width > 2 && prev.height > 2;
                else if (prev.type === "circle") isValid = prev.radius > 2;
                else if (prev.type === "ellipse") isValid = prev.radiusX > 2 && prev.radiusY > 2;
                else { const [x1, y1, x2, y2] = prev.points; isValid = Math.hypot(x2 - x1, y2 - y1) > 2; }
                if (isValid) setShapes((current) => [...current, prev]);
            }
            return null;
        });
    };

    useEffect(() => {
        window.addEventListener("mouseup", handleMouseUp);
        return () => window.removeEventListener("mouseup", handleMouseUp);
    }, []);

    return (
        <div ref={containerRef} className={`editor-canvas ${tool === "hand" ? "pan-mode" : ["rectangle", "circle", "line", "pen", "ellipse"].includes(tool) ? "draw-mode" : ""}`}>
            {canvasSize.width > 0 && canvasSize.height > 0 && (
                <Stage
                    width={canvasSize.width} height={canvasSize.height}
                    scaleX={view.scale} scaleY={view.scale} x={view.x} y={view.y}
                    draggable={tool === "hand"}
                    onDragMove={(e) => setView((v) => ({ ...v, x: e.target.x(), y: e.target.y() }))}
                    onWheel={handleWheel} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
                >
                    <Layer>
                        {shapes.map((shape) => {
                            if (shape.type === "rectangle") return <Rect key={shape.id} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} cornerRadius={8} />;
                            if (shape.type === "circle") return <KonvaCircle key={shape.id} x={shape.x} y={shape.y} radius={shape.radius} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
                            if (shape.type === "ellipse") return <KonvaEllipse key={shape.id} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
                            return <KonvaLine key={shape.id} points={shape.points} stroke={shape.stroke} strokeWidth={shape.strokeWidth} lineCap="round" lineJoin="round" />;
                        })}
                        {draftShape && (() => {
                            if (draftShape.type === "rectangle") return <Rect x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} cornerRadius={8} />;
                            if (draftShape.type === "circle") return <KonvaCircle x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} />;
                            if (draftShape.type === "ellipse") return <KonvaEllipse x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} />;
                            return <KonvaLine points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} lineCap="round" lineJoin="round" />;
                        })()}
                    </Layer>
                </Stage>
            )}
        </div>
    );
}