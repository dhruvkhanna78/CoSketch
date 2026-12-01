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
    strokeStyle: string;
    isFillTransparent: boolean;
}

const getDash = (style?: string) => {
    if (style === "dashed") return [10, 10];
    if (style === "dotted") return [2, 6];
    return undefined;
};

export function WhiteboardCanvas({ view, setView, shapes, setShapes, tool, fillColor, strokeColor, strokeWidth, strokeStyle, isFillTransparent }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
    const [eraserPosition, setEraserPosition] = useState<CanvasPosition | null>(null);
    const ERASER_SIZE = 20;
    const isDrawingRef = useRef(false);
    const startPointRef = useRef<CanvasPosition | null>(null);
    const isErasingRef = useRef(false);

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

    // Global mouseup to stop erasing even if mouse leaves the window
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            isErasingRef.current = false;
            handleStageMouseUp();
        };
        window.addEventListener("mouseup", handleGlobalMouseUp);
        return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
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

    const eraseShape = (shapeId: string) => {
        setShapes((current) => current.filter((item) => item.id !== shapeId));
    };

    // Native Konva Intersection logic (Much smoother!)
    const eraseAtPointer = (event: any) => {
        const stage = event.target.getStage();
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);

        // Use the math function instead of Konva's getIntersection
        setShapes((current) => {
            return current.filter((shape) => !isPointInShape(world, shape, 15));
            // Note: I set buffer to 15 so the eraser is a bit "fatter" and easier to use
        });
    };

    const handleStageMouseDown = (event: any) => {
        const stage = event.target.getStage();

        if (tool === "eraser") {
            isErasingRef.current = true;
            eraseAtPointer(event); // <-- Pass event here
            return;
        }

        if (!["rectangle", "circle", "ellipse", "line"].includes(tool)) return;

        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        isDrawingRef.current = true;
        startPointRef.current = world;

        const currentFill = isFillTransparent ? "" : fillColor;

        if (tool === "rectangle") {
            setDraftShape({ id: crypto.randomUUID(), type: "rectangle", x: world.x, y: world.y, width: 0, height: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
        } else if (tool === "line") {
            setDraftShape({ id: crypto.randomUUID(), type: "line", points: [world.x, world.y, world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle });
        } else if (tool === "ellipse") {
            setDraftShape({ id: crypto.randomUUID(), type: "ellipse", x: world.x, y: world.y, radiusX: 0, radiusY: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
        } else {
            setDraftShape({ id: crypto.randomUUID(), type: "circle", x: world.x, y: world.y, radius: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle });
        }
    };

    const handleStageMouseMove = (event: any) => {
        const stage = event.target.getStage();

        if (tool === "eraser") {
            const pointer = stage?.getPointerPosition();

            if (pointer) {
                setEraserPosition(toWorld(pointer));
            }

            if (isErasingRef.current) {
                eraseAtPointer(event);
            }

            return;
        }


        if (!isDrawingRef.current || !startPointRef.current) return;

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

    // Mathematical hit testing to bypass Konva's laggy hit canvas
    const isPointInShape = (point: CanvasPosition, shape: CanvasShape, buffer = 10) => {
        if (shape.type === "rectangle") {
            return (
                point.x >= shape.x - buffer &&
                point.x <= shape.x + shape.width + buffer &&
                point.y >= shape.y - buffer &&
                point.y <= shape.y + shape.height + buffer
            );
        }
        if (shape.type === "circle" || shape.type === "ellipse") {
            const rx = shape.type === "circle" ? shape.radius : shape.radiusX;
            const ry = shape.type === "circle" ? shape.radius : shape.radiusY;
            // Simple bounding box for circles/ellipses
            return (
                point.x >= shape.x - rx - buffer &&
                point.x <= shape.x + rx + buffer &&
                point.y >= shape.y - ry - buffer &&
                point.y <= shape.y + ry + buffer
            );
        }
        if (shape.type === "line") {
            // Check distance to the line segment
            const [x1, y1, x2, y2] = shape.points;
            const A = point.x - x1;
            const B = point.y - y1;
            const C = x2 - x1;
            const D = y2 - y1;

            const dot = A * C + B * D;
            const lenSq = C * C + D * D;
            let param = -1;
            if (lenSq !== 0) param = dot / lenSq;

            let xx, yy;
            if (param < 0) { xx = x1; yy = y1; }
            else if (param > 1) { xx = x2; yy = y2; }
            else { xx = x1 + param * C; yy = y1 + param * D; }

            const dx = point.x - xx;
            const dy = point.y - yy;
            return Math.sqrt(dx * dx + dy * dy) < buffer;
        }
        return false;
    };

    const handleStageMouseUp = () => {
        isErasingRef.current = false;

        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        startPointRef.current = null;

        setDraftShape((prev) => {
            if (prev) {
                let isValid = false;
                if (prev.type === "rectangle") isValid = prev.width > 2 && prev.height > 2;
                else if (prev.type === "circle") isValid = prev.radius > 2;
                else if (prev.type === "ellipse") isValid = prev.radiusX > 2 && prev.radiusY > 2;
                else {
                    const [x1, y1, x2, y2] = prev.points;
                    isValid = Math.hypot(x2 - x1, y2 - y1) > 2;
                }

                if (isValid) {
                    setShapes((current) => {
                        if (current.some((s) => s.id === prev.id)) return current;
                        return [...current, prev];
                    });
                }
            }
            return null;
        });
    };

    return (
        <div
            ref={containerRef}
            className={`editor-canvas ${tool === "hand" ? "pan-mode" :
                tool === "eraser" ? "eraser-mode" :
                    ["rectangle", "circle", "line", "pen", "ellipse"].includes(tool) ? "draw-mode" : ""
                }`}
        >
            {canvasSize.width > 0 && canvasSize.height > 0 && (
                <Stage
                    width={canvasSize.width} height={canvasSize.height}
                    scaleX={view.scale} scaleY={view.scale} x={view.x} y={view.y}
                    draggable={tool === "hand"}
                    onDragMove={(e) => setView((v) => ({ ...v, x: e.target.x(), y: e.target.y() }))}
                    onWheel={handleWheel}
                    onMouseDown={handleStageMouseDown}
                    onMouseMove={handleStageMouseMove}
                    onMouseUp={handleStageMouseUp}
                    onMouseLeave={handleStageMouseUp}
                >
                    <Layer>
                        {shapes.map((shape) => {
                            // hitStrokeWidth makes lines much easier to hit.
                            // We use fill="" (not "transparent") so Konva doesn't hit the empty middle.
                            const commonProps = {
                                key: shape.id,
                                id: shape.id,
                                hitStrokeWidth: 20,
                                perfectDrawEnabled: false,
                            };

                            if (shape.type === "rectangle") {
                                return <Rect {...commonProps} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} />;
                            }
                            if (shape.type === "circle") {
                                return <KonvaCircle {...commonProps} x={shape.x} y={shape.y} radius={shape.radius} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" />;
                            }
                            if (shape.type === "ellipse") {
                                return <KonvaEllipse {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" />;
                            }
                            return <KonvaLine {...commonProps} points={shape.points} stroke={shape.stroke} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" />;
                        })}

                        {tool === "eraser" && eraserPosition && (
                            <KonvaCircle
                                x={eraserPosition.x}
                                y={eraserPosition.y}
                                radius={5 / view.scale}
                                stroke="#5268d9"
                                strokeWidth={1.5 / view.scale}
                                fill="rgba(82, 104, 217, 0.15)"
                                listening={false}
                            />
                        )}

                        {/* Draft Shapes */}
                        {draftShape && (() => {
                            if (draftShape.type === "rectangle") {
                                return <Rect x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} perfectDrawEnabled={false} />;
                            }
                            if (draftShape.type === "circle") {
                                return <KonvaCircle x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                            }
                            if (draftShape.type === "ellipse") {
                                return <KonvaEllipse x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                            }
                            return <KonvaLine points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                        })()}
                    </Layer>
                </Stage>
            )}
        </div>
    );
}