import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { Stage, Layer, Rect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Line as KonvaLine, Transformer } from "react-konva";
import Konva from "konva";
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
    strokeStyle: string;
    isFillTransparent: boolean;
    selectedIds: string[];
    setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
    onLayerAction?: (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => void;
}

const getDash = (style?: string) => (style === "dashed" ? [10, 10] : style === "dotted" ? [2, 6] : undefined);

// Invisible-but-hittable fill so shapes with no fill still receive clicks inside
const HIT_FILL = "rgba(0,0,0,0.001)";

export function WhiteboardCanvas(props: Props) {
    const { view, setView, shapes, setShapes, tool, fillColor, strokeColor, strokeWidth, strokeStyle, isFillTransparent, selectedIds, setSelectedIds } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    const trRef = useRef<Konva.Transformer>(null);
    const stageRef = useRef<Konva.Stage>(null);

    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
    const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, width: number, height: number } | null>(null);

    const isDrawingRef = useRef(false);
    const startPointRef = useRef<CanvasPosition | null>(null);
    const isErasingRef = useRef(false);
    const isSelectingRef = useRef(false);

    // Manual drag state — snapshots shapes on mousedown so we can move all of them together
    const dragStateRef = useRef<{
        startPointer: CanvasPosition;
        snapshot: CanvasShape[];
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

    // Attach Transformer to selected nodes
    useLayoutEffect(() => {
        if (trRef.current && stageRef.current) {
            const nodes = selectedIds.map(id => stageRef.current?.findOne(`#${id}`)).filter(Boolean) as Konva.Node[];
            trRef.current.nodes(nodes);
            trRef.current.getLayer()?.batchDraw();
        }
    }, [selectedIds, shapes, tool, canvasSize]);

    const setCursor = (cursor: string) => {
        const container = stageRef.current?.container();
        if (container) container.style.cursor = cursor;
    };

    // Clear the move cursor when switching tools
    useEffect(() => {
        if (tool !== "select") setCursor("");
    }, [tool]);

    // Is the screen point inside the bounding box around the current selection?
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

    // Four-directional "move" cursor whenever pressing here would move something
    const updateCursor = (evt: MouseEvent) => {
        const stage = stageRef.current;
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

    const startDrag = (pointer: CanvasPosition, ids: string[]) => {
        dragStateRef.current = {
            startPointer: pointer,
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

    const isPointInShape = (point: CanvasPosition, shape: CanvasShape, buffer = 10) => {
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
        if (e.evt.button !== 0) return; // left button only

        const stage = e.target.getStage();
        const clickedOnEmpty = e.target === stage;

        if (tool === "eraser") { isErasingRef.current = true; eraseAtPointer(); return; }

        if (tool === "select") {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            if (clickedOnEmpty) {
                // Pressing inside the selection box (but not on a stroke) moves the selection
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
                    // Determine the selection after this click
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

                    // Start manual drag (not when shift-click just deselected this shape)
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

        // Manual dragging takes priority
        if (tool === "select" && dragStateRef.current) {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const drag = dragStateRef.current;
            const dx = (pointer.x - drag.startPointer.x) / view.scale;
            const dy = (pointer.y - drag.startPointer.y) / view.scale;

            setShapes((current) =>
                current.map((s) => {
                    const snap = drag.snapshot.find(x => x.id === s.id);
                    if (!snap) return s;

                    if ((snap.type === "rectangle" || snap.type === "circle" || snap.type === "ellipse") && (s.type === "rectangle" || s.type === "circle" || s.type === "ellipse")) {
                        return { ...s, x: snap.x + dx, y: snap.y + dy };
                    }
                    if (snap.type === "line" && s.type === "line") {
                        const [x1, y1, x2, y2] = snap.points;
                        return { ...s, points: [x1 + dx, y1 + dy, x2 + dx, y2 + dy] as [number, number, number, number] };
                    }
                    if (snap.type === "path" && s.type === "path") {
                        return { ...s, points: snap.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy)) };
                    }
                    return s;
                })
            );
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
            dragStateRef.current = null;
            updateCursor(evt);
        }

        if (tool === "select" && isSelectingRef.current && selectionBox) {
            isSelectingRef.current = false;
            const newSelected = shapes.filter(shape => {
                const sx = shape.type === "rectangle" ? shape.x : (shape.type === "circle" || shape.type === "ellipse") ? shape.x - (shape.type === "circle" ? shape.radius : shape.radiusX) : shape.points[0]!;
                const sy = shape.type === "rectangle" ? shape.y : (shape.type === "circle" || shape.type === "ellipse") ? shape.y - (shape.type === "circle" ? shape.radius : shape.radiusY) : shape.points[1]!;
                const sw = shape.type === "rectangle" ? shape.width : (shape.type === "circle" ? shape.radius * 2 : (shape.type === "ellipse" ? shape.radiusX * 2 : Math.abs(shape.points[2]! - shape.points[0]!)));
                const sh = shape.type === "rectangle" ? shape.height : (shape.type === "circle" ? shape.radius * 2 : (shape.type === "ellipse" ? shape.radiusY * 2 : Math.abs(shape.points[3]! - shape.points[1]!)));
                return (sx < selectionBox.x + selectionBox.width && sx + sw > selectionBox.x && sy < selectionBox.y + selectionBox.height && sy + sh > selectionBox.y);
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
                else { const [x1, y1, x2, y2] = prev.points; isValid = Math.hypot(x2 - x1, y2 - y1) > 2; }

                if (isValid) {
                    setShapes((current) => current.some((s) => s.id === prev.id) ? current : [...current, prev]);
                }
            }
            return null;
        });
    };

    // Track move/release on the window, so a drag isn't cut off when the pointer leaves a shape or the canvas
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

    // Fires once per transformed node
    const handleTransformEnd = (e: any) => {
        const node = e.target as Konva.Node;
        const id = node.id();

        // Read node values BEFORE resetting
        const x = node.x(), y = node.y();
        const scaleX = node.scaleX(), scaleY = node.scaleY();
        const rotation = node.rotation();
        const matrix = node.getTransform().copy();
        const isLinear = node.getClassName() === "Line";

        // Reset scale (but NOT position/rotation yet)
        node.setAttrs({ scaleX: 1, scaleY: 1, skewX: 0, skewY: 0 });
        if (isLinear) node.setAttrs({ x: 0, y: 0, rotation: 0 });

        // Define bake function for lines/paths
        const bake = (points: number[]) => {
            const out: number[] = [];
            for (let i = 0; i < points.length; i += 2) {
                const p = matrix.point({ x: points[i]!, y: points[i + 1]! });
                out.push(p.x, p.y);
            }
            return out;
        };

        setShapes((current) =>
            current.map((s) => {
                if (s.id !== id) return s;

                if (s.type === "rectangle") {
                    return {
                        ...s,
                        x,
                        y,
                        width: Math.max(5, s.width * scaleX),
                        height: Math.max(5, s.height * scaleY),
                        rotation,
                    };
                }
                if (s.type === "circle") {
                    return {
                        ...s,
                        x,
                        y,
                        radius: Math.max(2, s.radius * Math.max(scaleX, scaleY)),
                        rotation,
                    };
                }
                if (s.type === "ellipse") {
                    return {
                        ...s,
                        x,
                        y,
                        radiusX: Math.max(2, s.radiusX * scaleX),
                        radiusY: Math.max(2, s.radiusY * scaleY),
                        rotation,
                    };
                }

                // Lines & paths: bake transform into points, reset position/rotation
                if (s.type === "line") {
                    return { ...s, points: bake(s.points) as [number, number, number, number], rotation: 0 };
                }
                return { ...s, points: bake(s.points), rotation: 0 };
            })
        );
    };
    // Layers
    const handleLayerAction = (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => {
        if (selectedIds.length === 0) return;

        setShapes(prev => {
            const selected = prev.filter(s => selectedIds.includes(s.id));
            const others = prev.filter(s => !selectedIds.includes(s.id));

            if (action === "bringToFront") return [...others, ...selected];
            if (action === "sendToBack") return [...selected, ...others];

            // One-step forward/backward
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
        <div ref={containerRef} className={`editor-canvas ${tool === "hand" ? "pan-mode" : tool === "eraser" ? "eraser-mode" : ["rectangle", "circle", "line", "pen", "ellipse"].includes(tool) ? "draw-mode" : ""}`}>
            {canvasSize.width > 0 && canvasSize.height > 0 && (
                <Stage
                    ref={stageRef} width={canvasSize.width} height={canvasSize.height}
                    scaleX={view.scale} scaleY={view.scale} x={view.x} y={view.y}
                    draggable={tool === "hand"}
                    onDragMove={(e) => { if (e.target === e.target.getStage()) setView((v) => ({ ...v, x: e.target.x(), y: e.target.y() })); }}
                    onWheel={handleWheel} onMouseDown={handleMouseDown}
                >
                    <Layer>
                        {shapes.map((shape) => {
                            const isSelected = selectedIds.includes(shape.id);

                            const commonProps = {
                                id: shape.id,
                                hitStrokeWidth: 20,
                                perfectDrawEnabled: false,
                                draggable: false, // manual dragging only
                                listening: true,
                                onTransformEnd: handleTransformEnd,
                                stroke: isSelected ? "#5268d9" : shape.stroke,
                            };

                            if (shape.type === "rectangle")
                                return <Rect key={shape.id} {...commonProps} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} rotation={shape.rotation || 0} />;

                            if (shape.type === "circle")
                                return <KonvaCircle key={shape.id} {...commonProps} x={shape.x} y={shape.y} radius={shape.radius} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                            if (shape.type === "ellipse")
                                return <KonvaEllipse key={shape.id} {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                            // Lines & paths: node at origin, points are absolute world coords
                            if (shape.type === "path")
                                return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} rotation={shape.rotation || 0} />;

                            return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;
                        })}

                        {/* Draft Shapes */}
                        {draftShape && (() => {
                            if (draftShape.type === "rectangle") return <Rect x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} perfectDrawEnabled={false} />;
                            if (draftShape.type === "circle") return <KonvaCircle x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                            if (draftShape.type === "ellipse") return <KonvaEllipse x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                            if (draftShape.type === "path") return <KonvaLine x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} perfectDrawEnabled={false} />;
                            return <KonvaLine x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                        })()}

                        {/* Marquee Selection Box */}
                        {selectionBox && (
                            <Rect x={selectionBox.x} y={selectionBox.y} width={selectionBox.width} height={selectionBox.height} fill="rgba(82, 104, 217, 0.1)" stroke="#5268d9" strokeWidth={1 / view.scale} perfectDrawEnabled={false} />
                        )}

                        {/* Transformer */}
                        {tool === "select" && selectedIds.length > 0 && (
                            <Transformer
                                ref={trRef}
                                boundBoxFunc={(oldBox, newBox) => newBox.width < 5 || newBox.height < 5 ? oldBox : newBox}
                                rotateEnabled={true}
                                enabledAnchors={[
                                    "top-left", "top-center", "top-right",
                                    "middle-left", "middle-right",
                                    "bottom-left", "bottom-center", "bottom-right"
                                ]}
                            />
                        )}
                    </Layer>
                </Stage>
            )}
        </div>
    );
}