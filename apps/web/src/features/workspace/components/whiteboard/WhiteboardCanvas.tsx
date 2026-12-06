import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { Stage, Layer, Rect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Line as KonvaLine, Text as KonvaText } from "react-konva";
import Konva from "konva";
import { CanvasShape, CanvasPosition, ViewState, MIN_SCALE, MAX_SCALE } from "./types";
import { SelectionOverlay } from "./SelectionOverlay";

interface Props {
    view: ViewState;
    setView: React.Dispatch<React.SetStateAction<ViewState>>;
    shapes: CanvasShape[];
    setShapes: React.Dispatch<React.SetStateAction<CanvasShape[]>>;
    tool: string;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    strokeStyle: string;
    isFillTransparent: boolean;
    selectedIds: string[];
    setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
    onLayerAction?: (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => void;
}

const getDash = (style?: string) => (style === "dashed" ? [10, 10] : style === "dotted" ? [2, 6] : undefined);
const HIT_FILL = "rgba(0,0,0,0.001)";

const rotatePoint = (p: CanvasPosition, deg: number): CanvasPosition => {
    const r = (deg * Math.PI) / 180;
    return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) };
};

export function WhiteboardCanvas(props: Props) {
    const { view, setView, shapes, setShapes, tool, fillColor, strokeColor, strokeWidth, strokeStyle, isFillTransparent, selectedIds, setSelectedIds } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<Konva.Stage>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const [editingText, setEditingText] = useState<{ x: number, y: number, value: string, id?: string, fontSize?: number, fill?: string } | null>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
    const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, width: number, height: number } | null>(null);

    const isDrawingRef = useRef(false);
    const startPointRef = useRef<CanvasPosition | null>(null);
    const isErasingRef = useRef(false);
    const isSelectingRef = useRef(false);

    const dragStateRef = useRef<{
        startPointer: CanvasPosition;
        snapshot: CanvasShape[];
        dx: number;
        dy: number;
    } | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry) setCanvasSize({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const setCursor = (cursor: string) => {
        const container = stageRef.current?.container();
        if (container) container.style.cursor = cursor;
    };

    useEffect(() => {
        if (tool !== "select") setCursor("");
    }, [tool]);

    useEffect(() => {
        if (editingText && textareaRef.current) {
            const el = textareaRef.current;
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
        }
    }, [editingText?.id, editingText !== null]);

    const isInsideSelection = (point: CanvasPosition) => {
        const stage = stageRef.current;
        if (!stage) return false;
        const rects = selectedIds
            .map(id => stage.findOne(`#${id}`)?.getClientRect())
            .filter(Boolean) as { x: number, y: number, width: number, height: number }[];
        if (rects.length === 0) return false;
        return (
            point.x >= Math.min(...rects.map(r => r.x)) &&
            point.x <= Math.max(...rects.map(r => r.x + r.width)) &&
            point.y >= Math.min(...rects.map(r => r.y)) &&
            point.y <= Math.max(...rects.map(r => r.y + r.height))
        );
    };

    const updateCursor = (evt: MouseEvent) => {
        const stage = stageRef.current;
        if (tool === "text") return setCursor("text");
        if (!stage) return;
        if (tool !== "select") return setCursor("");
        if (dragStateRef.current) return setCursor("move");
        const pointer = stage.getPointerPosition();
        if (isSelectingRef.current || !pointer || !stage.container().contains(evt.target as Node)) return setCursor("");
        const hit = stage.getIntersection(pointer);
        const movable = hit
            ? shapes.some(s => s.id === hit.id())
            : !evt.shiftKey && isInsideSelection(pointer);
        setCursor(movable ? "move" : "");
    };

    const setHitTesting = (enabled: boolean) => {
        const layer = stageRef.current?.getLayers()[0];
        if (!layer || layer.listening() === enabled) return;
        layer.listening(enabled);
        if (enabled) layer.draw();
    };

    const startDrag = (pointer: CanvasPosition, ids: string[]) => {
        dragStateRef.current = {
            startPointer: pointer,
            dx: 0,
            dy: 0,
            snapshot: shapes
                .filter(s => ids.includes(s.id))
                .map(s => {
                    if (s.type === "line") return { ...s, points: [...s.points] as [number, number, number, number] };
                    if (s.type === "path") return { ...s, points: [...s.points] };
                    return { ...s };
                }),
        };
        setCursor("move");
    };

    const commitDrag = ({ snapshot, dx, dy }: { snapshot: CanvasShape[]; dx: number; dy: number }) => {
        if (dx === 0 && dy === 0) return;
        const moved = new Map(snapshot.map(s => [s.id, s]));
        snapshot.forEach(s => {
            if (s.type === "line" || s.type === "path") stageRef.current?.findOne(`#${s.id}`)?.position({ x: 0, y: 0 });
        });
        setShapes((current) =>
            current.map((s) => {
                const snap = moved.get(s.id);
                if (!snap) return s;
                if (snap.type === "line" || snap.type === "path") {
                    const d = rotatePoint({ x: dx, y: dy }, -(snap.rotation || 0));
                    const points = snap.points.map((p, i) => (i % 2 === 0 ? p + d.x : p + d.y));
                    return { ...s, points } as CanvasShape;
                }
                return { ...s, x: (snap as any).x + dx, y: (snap as any).y + dy } as CanvasShape; // ✅ Fixed TS error
            })
        );
    };

    const zoomAtPoint = (nextScale: number, point: CanvasPosition) => {
        setView((v) => {
            const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
            const wx = (point.x - v.x) / v.scale;
            const wy = (point.y - v.y) / v.scale;
            return { scale: s, x: point.x - wx * s, y: point.y - wy * s };
        });
    };

    const handleWheel = (e: any) => {
        e.evt.preventDefault();
        const pointer = e.target.getStage()?.getPointerPosition();
        if (!pointer) return;
        if (e.evt.ctrlKey) {
            zoomAtPoint(view.scale * Math.pow(1.0015, -e.evt.deltaY), pointer);
        } else if (e.evt.shiftKey) {
            setView((v) => ({ ...v, x: v.x - (e.evt.deltaX || e.evt.deltaY) }));
        } else {
            setView((v) => ({ ...v, y: v.y - e.evt.deltaY }));
        }
    };

    const toWorld = (p: CanvasPosition): CanvasPosition => ({
        x: (p.x - view.x) / view.scale,
        y: (p.y - view.y) / view.scale,
    });

    const isPointInShape = (target: CanvasPosition, shape: CanvasShape, buffer = 10) => {
        // ✅ Text ke liye alag logic
        if (shape.type === "text") {
            const fontSize = shape.fontSize || 20;
            // Estimate text bounds
            const lines = shape.text.split("\n");
            const width = Math.max(...lines.map(l => l.length), 1) * fontSize * 0.6;
            const height = lines.length * fontSize * 1.2;

            // Rotate target into text's local space
            const origin = { x: shape.x, y: shape.y };
            const local = rotatePoint({ x: target.x - origin.x, y: target.y - origin.y }, -(shape.rotation || 0));
            const point = { x: local.x + origin.x, y: local.y + origin.y };

            return (
                point.x >= shape.x - buffer &&
                point.x <= shape.x + width + buffer &&
                point.y >= shape.y - buffer &&
                point.y <= shape.y + height + buffer
            );
        }

        // Move the point into the shape's own unrotated space
        const origin = shape.type === "line" || shape.type === "path" ? { x: 0, y: 0 } : { x: (shape as any).x, y: (shape as any).y };
        const local = rotatePoint({ x: target.x - origin.x, y: target.y - origin.y }, -(shape.rotation || 0));
        const point = { x: local.x + origin.x, y: local.y + origin.y };

        if (shape.type === "rectangle") return (point.x >= shape.x - buffer && point.x <= shape.x + shape.width + buffer && point.y >= shape.y - buffer && point.y <= shape.y + shape.height + buffer);
        if (shape.type === "circle" || shape.type === "ellipse") {
            const rx = shape.type === "circle" ? shape.radius : shape.radiusX;
            const ry = shape.type === "circle" ? shape.radius : shape.radiusY;
            return (point.x >= shape.x - rx - buffer && point.x <= shape.x + rx + buffer && point.y >= shape.y - ry - buffer && point.y <= shape.y + ry + buffer);
        }
        if (shape.type === "line" || shape.type === "path") {
            const pts = shape.points;
            if (!pts || pts.length < 4) return false;
            for (let i = 0; i < pts.length - 2; i += 2) {
                const x1 = pts[i]!, y1 = pts[i + 1]!, x2 = pts[i + 2]!, y2 = pts[i + 3]!;
                const A = point.x - x1, B = point.y - y1, C = x2 - x1, D = y2 - y1;
                const dot = A * C + B * D, lenSq = C * C + D * D;
                let param = lenSq !== 0 ? dot / lenSq : -1;
                let xx = param < 0 ? x1 : param > 1 ? x2 : x1 + param * C;
                let yy = param < 0 ? y1 : param > 1 ? y2 : y1 + param * D;
                if (Math.hypot(point.x - xx, point.y - yy) < buffer) return true;
            }
        }

        return false;
    };

    const eraseAtPointer = () => {
        const pointer = stageRef.current?.getPointerPosition();
        if (!pointer) return;
        const world = toWorld(pointer);
        setShapes((current) => current.filter((shape) => !isPointInShape(world, shape, 15)));
    };

    const handleMouseDown = (e: any) => {
        if (e.evt.button !== undefined && e.evt.button !== 0) return;

        const stage = e.target.getStage();
        const clickedOnEmpty = e.target === stage;

        if (tool === "eraser") { isErasingRef.current = true; eraseAtPointer(); return; }

        if (tool === "text") {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const world = toWorld(pointer);
            setEditingText({ x: world.x, y: world.y, value: "" });
            setSelectedIds([]);
            return;
        }

        if (tool === "select") {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            if (clickedOnEmpty) {
                if (!e.evt.shiftKey && isInsideSelection(pointer)) {
                    startDrag(pointer, selectedIds);
                    return;
                }
                const world = toWorld(pointer);
                isSelectingRef.current = true;
                startPointRef.current = world;
                setSelectionBox({ x: world.x, y: world.y, width: 0, height: 0 });
                if (!e.evt.shiftKey) setSelectedIds([]);
            } else {
                const shapeId = e.target.id();
                if (shapeId) {
                    let nextSelection: string[];
                    if (e.evt.shiftKey) {
                        nextSelection = selectedIds.includes(shapeId)
                            ? selectedIds.filter(id => id !== shapeId)
                            : [...selectedIds, shapeId];
                        setSelectedIds(nextSelection);
                    } else if (!selectedIds.includes(shapeId)) {
                        nextSelection = [shapeId];
                        setSelectedIds(nextSelection);
                    } else {
                        nextSelection = selectedIds;
                    }

                    if (nextSelection.includes(shapeId)) startDrag(pointer, nextSelection);
                }
            }
            return;
        }

        if (!["rectangle", "circle", "ellipse", "line", "pen"].includes(tool)) return;
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        isDrawingRef.current = true;
        startPointRef.current = world;
        const currentFill = isFillTransparent ? "" : fillColor;

        if (tool === "rectangle") setDraftShape({ id: crypto.randomUUID(), type: "rectangle", x: world.x, y: world.y, width: 0, height: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
        else if (tool === "line") setDraftShape({ id: crypto.randomUUID(), type: "line", points: [world.x, world.y, world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle });
        else if (tool === "ellipse") setDraftShape({ id: crypto.randomUUID(), type: "ellipse", x: world.x, y: world.y, radiusX: 0, radiusY: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
        else if (tool === "pen") setDraftShape({ id: crypto.randomUUID(), type: "path", points: [world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle });
        else setDraftShape({ id: crypto.randomUUID(), type: "circle", x: world.x, y: world.y, radius: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
    };

    const handleMouseMove = (evt: PointerEvent) => {
        const stage = stageRef.current;
        if (!stage) return;
        stage.setPointersPositions(evt);
        updateCursor(evt);

        if (tool === "select" && dragStateRef.current) {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const drag = dragStateRef.current;
            drag.dx = (pointer.x - drag.startPointer.x) / view.scale;
            drag.dy = (pointer.y - drag.startPointer.y) / view.scale;

            setHitTesting(false);
            for (const snap of drag.snapshot) {
                const node = stage.findOne(`#${snap.id}`);
                if (snap.type === "line" || snap.type === "path") node?.position({ x: drag.dx, y: drag.dy });
                else node?.position({ x: (snap as any).x + drag.dx, y: (snap as any).y + drag.dy });
            }
            return;
        }

        if (tool === "eraser") { if (isErasingRef.current) eraseAtPointer(); return; }

        if (tool === "select" && isSelectingRef.current && startPointRef.current) {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const world = toWorld(pointer);
            const start = startPointRef.current;
            setSelectionBox({ x: Math.min(start.x, world.x), y: Math.min(start.y, world.y), width: Math.abs(world.x - start.x), height: Math.abs(world.y - start.y) });
            return;
        }

        if (!isDrawingRef.current || !startPointRef.current) return;
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        const world = toWorld(pointer);
        const start = startPointRef.current;

        setDraftShape((prev) => {
            if (!prev) return prev;
            if (prev.type === "rectangle") return { ...prev, x: Math.min(start.x, world.x), y: Math.min(start.y, world.y), width: Math.abs(world.x - start.x), height: Math.abs(world.y - start.y) };
            if (prev.type === "circle") return { ...prev, x: start.x, y: start.y, radius: Math.hypot(world.x - start.x, world.y - start.y) * 0.7 };
            if (prev.type === "ellipse") return { ...prev, x: (start.x + world.x) / 2, y: (start.y + world.y) / 2, radiusX: Math.abs(world.x - start.x) / 2, radiusY: Math.abs(world.y - start.y) / 2 };
            if (prev.type === "path") return { ...prev, points: [...prev.points, world.x, world.y] };
            return { ...prev, points: [start.x, start.y, world.x, world.y] };
        });
    };

    const handleMouseUp = (evt: PointerEvent) => {
        isErasingRef.current = false;

        if (dragStateRef.current) {
            commitDrag(dragStateRef.current);
            dragStateRef.current = null;
            setHitTesting(true);
            updateCursor(evt);
        }

        if (tool === "select" && isSelectingRef.current && selectionBox) {
            isSelectingRef.current = false;
            const newSelected = shapes.filter(shape => {
                const stage = stageRef.current;
                const box = stage?.findOne(`#${shape.id}`)?.getClientRect({ relativeTo: stage, skipShadow: true });
                if (!box) return false;
                return (box.x < selectionBox.x + selectionBox.width && box.x + box.width > selectionBox.x && box.y < selectionBox.y + selectionBox.height && box.y + box.height > selectionBox.y);
            }).map(s => s.id);

            setSelectedIds(prev => evt.shiftKey ? Array.from(new Set([...prev, ...newSelected])) : newSelected);
            setSelectionBox(null);
            return;
        }

        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        startPointRef.current = null;

        setDraftShape((prev) => {
            if (prev) {
                let isValid = false;
                if (prev.type === "rectangle") isValid = prev.width > 2 && prev.height > 2;
                else if (prev.type === "circle") isValid = prev.radius > 2;
                else if (prev.type === "ellipse") isValid = prev.radiusX > 2 && prev.radiusY > 2;
                else if (prev.type === "path") isValid = prev.points.length > 4;
                else if (prev.type === "line") { const [x1, y1, x2, y2] = prev.points; isValid = Math.hypot(x2 - x1, y2 - y1) > 2; }

                if (isValid) {
                    setShapes((current) => current.some((s) => s.id === prev.id) ? current : [...current, prev]);
                }
            }
            return null;
        });
    };

    const pointerHandlersRef = useRef({ move: handleMouseMove, up: handleMouseUp });
    useLayoutEffect(() => {
        pointerHandlersRef.current = { move: handleMouseMove, up: handleMouseUp };
    });

    useEffect(() => {
        const move = (e: PointerEvent) => pointerHandlersRef.current.move(e);
        const up = (e: PointerEvent) => pointerHandlersRef.current.up(e);
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
        return () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
        };
    }, []);

    const selected = shapes.filter(s => selectedIds.includes(s.id));

    useEffect(() => {
        if (selectedIds.length === 0) return;
        const currentFill = isFillTransparent ? "" : fillColor;
        setShapes((current) =>
            current.map((shape) => {
                if (selectedIds.includes(shape.id)) {
                    if (shape.type === "line" || shape.type === "path") {
                        return { ...shape, stroke: strokeColor };
                    }
                    if (shape.type === "text") {
                        return { ...shape, fill: strokeColor }; // Text uses fill for color
                    }
                    return { ...shape, fill: currentFill, stroke: strokeColor };
                }
                return shape;
            })
        );
    }, [fillColor, strokeColor, isFillTransparent]);

    const handleLayerAction = (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => {
        if (selectedIds.length === 0) return;
        setShapes(prev => {
            const selected = prev.filter(s => selectedIds.includes(s.id));
            const others = prev.filter(s => !selectedIds.includes(s.id));
            if (action === "bringToFront") return [...others, ...selected];
            if (action === "sendToBack") return [...selected, ...others];
            const next = [...prev];
            if (action === "sendBackward") {
                for (let i = 1; i < next.length; i++) {
                    const curr = next[i];
                    const above = next[i - 1];
                    if (curr && above && selectedIds.includes(curr.id) && !selectedIds.includes(above.id)) {
                        next[i] = above;
                        next[i - 1] = curr;
                    }
                }
            } else if (action === "bringForward") {
                for (let i = next.length - 2; i >= 0; i--) {
                    const curr = next[i];
                    const below = next[i + 1];
                    if (curr && below && selectedIds.includes(curr.id) && !selectedIds.includes(below.id)) {
                        next[i] = below;
                        next[i + 1] = curr;
                    }
                }
            }
            return next;
        });
    };

    return (
        <div ref={containerRef} className={`editor-canvas ${tool === "hand" ? "pan-mode" : tool === "eraser" ? "eraser-mode" : ["rectangle", "circle", "line", "pen", "ellipse", "text"].includes(tool) ? "draw-mode" : ""}`}>
            {canvasSize.width > 0 && canvasSize.height > 0 && (
                <div style={{ position: "relative", width: canvasSize.width, height: canvasSize.height }}>
                    <Stage
                        ref={stageRef} width={canvasSize.width} height={canvasSize.height}
                        scaleX={view.scale} scaleY={view.scale} x={view.x} y={view.y}
                        draggable={tool === "hand"}
                        onDragMove={(e) => { if (e.target === e.target.getStage()) setView((v) => ({ ...v, x: e.target.x(), y: e.target.y() })); }}
                        onWheel={handleWheel} onMouseDown={handleMouseDown}
                    >
                        <Layer>
                            {shapes.map((shape) => {
                                const commonProps = {
                                    id: shape.id,
                                    hitStrokeWidth: 20,
                                    perfectDrawEnabled: false,
                                    draggable: false,
                                    listening: true,
                                    stroke: shape.stroke,
                                };

                                if (shape.type === "rectangle")
                                    return <Rect key={shape.id} {...commonProps} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} rotation={shape.rotation || 0} />;

                                if (shape.type === "circle")
                                    return <KonvaEllipse key={shape.id} {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radius} radiusY={shape.radius} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                                if (shape.type === "ellipse")
                                    return <KonvaEllipse key={shape.id} {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                                if (shape.type === "path")
                                    return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} rotation={shape.rotation || 0} />;

                                if (shape.type === "text") {
                                    const fontSize = shape.fontSize || 20;
                                    const lines = shape.text.split("\n");
                                    const textWidth = Math.max(...lines.map(l => l.length), 1) * fontSize * 0.6;
                                    return (
                                        <KonvaText
                                            key={shape.id}
                                            {...commonProps}
                                            x={shape.x}
                                            y={shape.y}
                                            width={textWidth}
                                            wrap="none"
                                            text={shape.text}
                                            fontSize={fontSize}
                                            fontFamily="sans-serif"
                                            fill={shape.fill || "#000000"}
                                            stroke={undefined}
                                            rotation={shape.rotation || 0}
                                            visible={editingText?.id !== shape.id}
                                            onDblClick={() => setEditingText({ x: shape.x, y: shape.y, value: shape.text, id: shape.id, fontSize, fill: shape.fill || strokeColor })}
                                            onDblTap={() => setEditingText({ x: shape.x, y: shape.y, value: shape.text, id: shape.id, fontSize, fill: shape.fill || strokeColor })}
                                        />
                                    );
                                }

                                return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;
                            })}

                            {/* Draft Shapes */}
                            {draftShape && (() => {
                                if (draftShape.type === "rectangle") return <Rect x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} perfectDrawEnabled={false} />;

                                if (draftShape.type === "circle") return <KonvaCircle x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;

                                if (draftShape.type === "ellipse") return <KonvaEllipse x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;

                                // ✅ Yahan path ke liye type assertion lagaya
                                if (draftShape.type === "path") return <KonvaLine x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} perfectDrawEnabled={false} />;

                                // ✅ Yahan line ke liye type assertion lagaya (TextShape ko yahan aane se rokne ke liye)
                                if (draftShape.type === "line") return <KonvaLine x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;

                                return null; // Kuch aur ho toh null return kardo
                            })()}

                            {selectionBox && (
                                <Rect x={selectionBox.x} y={selectionBox.y} width={selectionBox.width} height={selectionBox.height} fill="rgba(82, 104, 217, 0.1)" stroke="#5268d9" strokeWidth={1 / view.scale} perfectDrawEnabled={false} />
                            )}

                        </Layer>
                    </Stage>
                    {tool === "select" && (
                        <SelectionOverlay key={selectedIds.join()} stageRef={stageRef} view={view} width={canvasSize.width} height={canvasSize.height} shapes={selected} setShapes={setShapes} />
                    )}
                    {editingText && (
                        <textarea
                            ref={textareaRef}
                            value={editingText.value}
                            onChange={(e) => setEditingText({ ...editingText, value: e.target.value })}
                            onBlur={() => {
                                const val = editingText.value;
                                if (val.trim()) {
                                    if (editingText.id) {
                                        setShapes(prev => prev.map(s => s.id === editingText.id ? { ...s, text: val } : s));
                                    } else {
                                        setShapes(prev => [...prev, {
                                            id: crypto.randomUUID(),
                                            type: "text",
                                            x: editingText.x,
                                            y: editingText.y,
                                            text: val,
                                            fontSize: editingText.fontSize || 20,
                                            fill: editingText.fill || strokeColor,
                                            stroke: "transparent",
                                            strokeWidth: 0,
                                            strokeStyle: "solid",
                                            rotation: 0
                                        }]);
                                    }
                                } else if (editingText.id) {
                                    setShapes(prev => prev.filter(s => s.id !== editingText.id));
                                }
                                setEditingText(null);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Escape") setEditingText(null);
                            }}
                            style={{
                                position: "absolute",
                                left: editingText.x * view.scale + view.x,
                                top: editingText.y * view.scale + view.y,
                                minWidth: Math.max(100, (editingText.value.length * 10) * view.scale) + "px",
                                minHeight: (editingText.fontSize || 20) * 1.2 * view.scale + "px",
                                background: "transparent",
                                border: `1.5px dashed #4f6bed`,
                                outline: "none",
                                resize: "none",
                                overflow: "hidden",
                                fontFamily: "sans-serif",
                                fontSize: `${(editingText.fontSize || 20) * view.scale}px`,
                                color: editingText.fill || strokeColor,
                                padding: "0",
                                margin: "0",
                                lineHeight: 1.2,
                                zIndex: 9999
                            }}
                        />
                    )}
                </div>
            )}
        </div>
    );
}