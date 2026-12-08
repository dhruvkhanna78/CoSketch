import { useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import { Stage, Layer, Rect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Line as KonvaLine, Text as KonvaText, Arrow } from "react-konva";
import Konva from "konva";
import { CanvasShape, CanvasPosition, ViewState, MIN_SCALE, MAX_SCALE } from "./types";
import { SelectionOverlay } from "./SelectionOverlay";
import { measureText, getMaxTextWidth } from "./textMetrics";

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
    opacity: number;
    selectedIds: string[];
    setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
    onLayerAction?: (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => void;
}

type TextShapeType = Extract<CanvasShape, { type: "text" }>;

const getDash = (style?: string) => (style === "dashed" ? [10, 10] : style === "dotted" ? [2, 6] : undefined);
const HIT_FILL = "rgba(0,0,0,0.001)";

const rotatePoint = (p: CanvasPosition, deg: number): CanvasPosition => {
    const r = (deg * Math.PI) / 180;
    return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) };
};

export function WhiteboardCanvas(props: Props) {
    const { view, setView, shapes, setShapes, tool, fillColor, strokeColor, strokeWidth, strokeStyle, isFillTransparent, opacity, selectedIds, setSelectedIds } = props;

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

    // ✅ Download Event Listener
    useEffect(() => {
        const handleDownload = (e: any) => {
            const format = e.detail; // "png", "pdf", ya "svg"
            const stage = stageRef.current;
            if (!stage) return;

            // Selection hatao taaki download mein border na aaye
            const current = selectedIds;
            setSelectedIds([]);

            setTimeout(() => {
                if (format === "svg") {
                    // SVG Download
                    // Konva SVG export direct support karta hai (browser ke through)
                    // Par hum direct toDataURL nahi kar sakte SVG ke liye, hume image banakar SVG wrapper mein daalna padega
                    const dataURL = stage.toDataURL({ pixelRatio: 2 });
                    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${stage.width()}" height="${stage.height()}">
                        <image href="${dataURL}" width="${stage.width()}" height="${stage.height()}" />
                    </svg>`;
                    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.download = `whiteboard.svg`;
                    link.href = url;
                    link.click();
                    URL.revokeObjectURL(url);
                } else {
                    const dataURL = stage.toDataURL({
                        mimeType: format === "png" ? "image/png" : "image/jpeg",
                        quality: 1,
                        pixelRatio: 2,
                    });

                    if (format === "pdf") {
                        const win = window.open("", "_blank");
                        if (win) {
                            win.document.write(`<img src="${dataURL}" style="width:100%;" />`);
                            win.document.close();
                            win.focus();
                            win.print();
                        }
                    } else {
                        const link = document.createElement("a");
                        link.download = `whiteboard.${format}`;
                        link.href = dataURL;
                        link.click();
                    }
                }

                setSelectedIds(current);
            }, 100);
        };

        window.addEventListener("download-whiteboard", handleDownload);
        return () => window.removeEventListener("download-whiteboard", handleDownload);
    }, [selectedIds]);

    const setCursor = (cursor: string) => {
        const container = stageRef.current?.container();
        if (container) container.style.cursor = cursor;
    };

    useEffect(() => {
        if (tool !== "select") setCursor("");
    }, [tool]);

    // Textarea open hote hi focus do
    useEffect(() => {
        if (!editingText) return;
        const raf = requestAnimationFrame(() => {
            const el = textareaRef.current;
            if (!el) return;
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
        });
        return () => cancelAnimationFrame(raf);
    }, [editingText?.id, editingText !== null]);

    // ---------- TEXT EDITING ----------

    const startEditText = (shape: TextShapeType) => {
        setSelectedIds([]); // edit ke time selection box hata do
        setEditingText({
            x: shape.x,
            y: shape.y,
            value: shape.text,
            id: shape.id,
            fontSize: shape.fontSize || 20,
            fill: shape.fill || strokeColor,
        });
    };

    const commitText = () => {
        const et = editingText;
        if (!et) return;
        const val = et.value;
        if (val.trim()) {
            if (et.id) {
                setShapes(prev => prev.map(s => (s.id === et.id ? { ...s, text: val } : s)) as CanvasShape[]);
                setSelectedIds([et.id]); // edit ke baad wapas select ho jaye
            } else {
                setShapes(prev => [...prev, {
                    id: crypto.randomUUID(),
                    type: "text",
                    x: et.x,
                    y: et.y,
                    text: val,
                    fontSize: et.fontSize || 20,
                    fill: et.fill || strokeColor,
                    stroke: "transparent",
                    strokeWidth: 0,
                    strokeStyle: "solid",
                    rotation: 0,
                    opacity,
                } as CanvasShape]);
            }
        } else if (et.id) {
            setShapes(prev => prev.filter(s => s.id !== et.id));
        }
        setEditingText(null);
    };

    // Select mode mein: double click se text edit
    const handleDoubleClick = (e: React.MouseEvent) => {
        if (tool !== "select" || editingText) return;
        const stage = stageRef.current;
        if (!stage) return;
        stage.setPointersPositions(e.nativeEvent);
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        const shape = findTextAt(toWorld(pointer));
        if (shape) startEditText(shape);
    };

    // Select mode mein: selected text pe Enter dabao to edit
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Enter" || editingText || tool !== "select" || selectedIds.length !== 1) return;
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
            const shape = shapes.find(s => s.id === selectedIds[0]);
            if (shape && shape.type === "text") {
                e.preventDefault();
                startEditText(shape);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editingText, tool, selectedIds, shapes]);

    // ---------- SELECTION / DRAG ----------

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
        const hitId = hit?.id() || hit?.getParent()?.id();
        const movable = hitId
            ? shapes.some(s => s.id === hitId)
            : !!findTextAt(toWorld(pointer)) || (!evt.shiftKey && isInsideSelection(pointer));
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
                    if (s.type === "line" || s.type === "arrow") return { ...s, points: [...s.points] as [number, number, number, number] };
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
            if (s.type === "line" || s.type === "path" || s.type === "arrow") stageRef.current?.findOne(`#${s.id}`)?.position({ x: 0, y: 0 });
        });
        setShapes((current) =>
            current.map((s) => {
                const snap = moved.get(s.id);
                if (!snap) return s;
                if (snap.type === "line" || snap.type === "path" || snap.type === "arrow") {
                    const d = rotatePoint({ x: dx, y: dy }, -(snap.rotation || 0));
                    const points = (snap.points as number[]).map((p, i) => (i % 2 === 0 ? p + d.x : p + d.y));
                    return { ...s, points } as CanvasShape;
                }
                return { ...s, x: (snap as any).x + dx, y: (snap as any).y + dy } as CanvasShape;
            })
        );
    };

    // ---------- VIEW / ZOOM ----------

    const zoomAtPoint = (nextScale: number, point: CanvasPosition) => {
        setView((v) => {
            const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
            const wx = (point.x - v.x) / v.scale;
            const wy = (point.y - v.y) / v.scale;
            return { scale: s, x: point.x - wx * s, y: point.y - wy * s };
        });
    };

    const handleZoomIn = () => {
        zoomAtPoint(view.scale * 1.2, { x: canvasSize.width / 2, y: canvasSize.height / 2 });
    };

    const handleZoomOut = () => {
        zoomAtPoint(view.scale / 1.2, { x: canvasSize.width / 2, y: canvasSize.height / 2 });
    };

    const handleResetZoom = () => {
        zoomAtPoint(1, { x: canvasSize.width / 2, y: canvasSize.height / 2 });
    };

    const handleFitToScreen = () => {
        if (shapes.length === 0) {
            handleResetZoom();
            return;
        }
        const stage = stageRef.current;
        if (!stage) return;

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        shapes.forEach(shape => {
            const node = stage.findOne(`#${shape.id}`);
            if (node) {
                const box = node.getClientRect({ relativeTo: stage });
                if (box.width === 0 && box.height === 0) return;
                minX = Math.min(minX, box.x);
                minY = Math.min(minY, box.y);
                maxX = Math.max(maxX, box.x + box.width);
                maxY = Math.max(maxY, box.y + box.height);
            }
        });

        if (minX === Infinity) return;

        const padding = 100;
        const width = maxX - minX;
        const height = maxY - minY;
        const scaleX = (canvasSize.width - padding * 2) / (width || 1);
        const scaleY = (canvasSize.height - padding * 2) / (height || 1);
        // Chhote content ko zoom in nahi karega, sirf fit karega (max 100%)
        const newScale = Math.min(Math.max(Math.min(scaleX, scaleY, 1), MIN_SCALE), MAX_SCALE);

        const newX = (canvasSize.width - width * newScale) / 2 - minX * newScale;
        const newY = (canvasSize.height - height * newScale) / 2 - minY * newScale;

        setView({ scale: newScale, x: newX, y: newY });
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

    // ---------- HIT TEST / ERASER ----------

    const isPointInShape = (target: CanvasPosition, shape: CanvasShape, buffer = 10) => {
        if (shape.type === "text") {
            const { width, height } = measureText(shape.text, shape.fontSize || 20);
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

        const origin = shape.type === "line" || shape.type === "path" || shape.type === "arrow" ? { x: 0, y: 0 } : { x: (shape as any).x, y: (shape as any).y };
        const local = rotatePoint({ x: target.x - origin.x, y: target.y - origin.y }, -(shape.rotation || 0));
        const point = { x: local.x + origin.x, y: local.y + origin.y };

        if (shape.type === "rectangle") return (point.x >= shape.x - buffer && point.x <= shape.x + shape.width + buffer && point.y >= shape.y - buffer && point.y <= shape.y + shape.height + buffer);
        if (shape.type === "circle" || shape.type === "ellipse") {
            const rx = shape.type === "circle" ? shape.radius : shape.radiusX;
            const ry = shape.type === "circle" ? shape.radius : shape.radiusY;
            return (point.x >= shape.x - rx - buffer && point.x <= shape.x + rx + buffer && point.y >= shape.y - ry - buffer && point.y <= shape.y + ry + buffer);
        }
        if (shape.type === "line" || shape.type === "path" || shape.type === "arrow") {
            const pts = shape.points;
            if (!pts || pts.length < 4) return false;
            for (let i = 0; i < pts.length - 2; i += 2) {
                const x1 = pts[i]!, y1 = pts[i + 1]!, x2 = pts[i + 2]!, y2 = pts[i + 3]!;
                const A = point.x - x1, B = point.y - y1, C = x2 - x1, D = y2 - y1;
                const dot = A * C + B * D, lenSq = C * C + D * D;
                const param = lenSq !== 0 ? dot / lenSq : -1;
                const xx = param < 0 ? x1 : param > 1 ? x2 : x1 + param * C;
                const yy = param < 0 ? y1 : param > 1 ? y2 : y1 + param * D;
                if (Math.hypot(point.x - xx, point.y - yy) < buffer) return true;
            }
        }
        return false;
    };

    // Konva ke hit-test pe depend nahi: text ko khud measure karke dhundhte hain
    const findTextAt = (world: CanvasPosition): TextShapeType | undefined => {
        for (let i = shapes.length - 1; i >= 0; i--) {
            const s = shapes[i]!;
            if (s.type === "text" && isPointInShape(world, s, 4)) return s;
        }
        return undefined;
    };

    const eraseAtPointer = () => {
        const pointer = stageRef.current?.getPointerPosition();
        if (!pointer) return;
        const world = toWorld(pointer);
        setShapes((current) => current.filter((shape) => !isPointInShape(world, shape, 15)));
    };

    // ---------- MOUSE HANDLERS ----------

    const handleMouseDown = (e: any) => {
        if (e.evt.button !== undefined && e.evt.button !== 0) return;

        const stage = e.target.getStage();
        if (!stage) return;
        const clickedOnEmpty = e.target === stage;

        if (tool === "eraser") { isErasingRef.current = true; eraseAtPointer(); return; }

        if (tool === "text") {
            e.evt.preventDefault(); // focus canvas pe jaane se rokta hai
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const world = toWorld(pointer);
            const existing = findTextAt(world);

            if (editingText) {
                if (existing && existing.id === editingText.id) return; // isi text ke andar click: editing chalne do
                commitText(); // purana text save karo
            }

            // Agar kisi existing text pe click kiya to usko edit karo
            if (existing) {
                startEditText(existing);
                return;
            }

            setEditingText({ x: world.x, y: world.y, value: "", fontSize: 20, fill: strokeColor });
            setSelectedIds([]);
            return;
        }

        if (tool === "select") {
            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            // Khali jagah pe click hua ho tab bhi agar wahan text hai to wahi target maano
            const textHit = clickedOnEmpty ? findTextAt(toWorld(pointer)) : undefined;
            const targetId: string = textHit ? textHit.id : clickedOnEmpty ? "" : (e.target.id() || e.target.getParent()?.id() || "");

            if (!targetId) {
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
                const shapeId = targetId;
                if (shapes.some(s => s.id === shapeId)) {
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

        if (!["rectangle", "circle", "ellipse", "line", "arrow", "pen"].includes(tool)) return;
        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        isDrawingRef.current = true;
        startPointRef.current = world;
        const currentFill = isFillTransparent ? "" : fillColor;

        if (tool === "rectangle") setDraftShape({ id: crypto.randomUUID(), type: "rectangle", x: world.x, y: world.y, width: 0, height: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle, opacity });
        else if (tool === "line") setDraftShape({ id: crypto.randomUUID(), type: "line", points: [world.x, world.y, world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle, opacity });
        else if (tool === "arrow") setDraftShape({ id: crypto.randomUUID(), type: "arrow", points: [world.x, world.y, world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle, opacity });
        else if (tool === "ellipse") setDraftShape({ id: crypto.randomUUID(), type: "ellipse", x: world.x, y: world.y, radiusX: 0, radiusY: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle, opacity });
        else if (tool === "pen") setDraftShape({ id: crypto.randomUUID(), type: "path", points: [world.x, world.y], stroke: strokeColor, strokeWidth, strokeStyle, opacity });
        else setDraftShape({ id: crypto.randomUUID(), type: "circle", x: world.x, y: world.y, radius: 0, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle, opacity });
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
                if (snap.type === "line" || snap.type === "path" || snap.type === "arrow") node?.position({ x: drag.dx, y: drag.dy });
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
            return { ...prev, points: [start.x, start.y, world.x, world.y] } as CanvasShape;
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
                else if (prev.type === "line" || prev.type === "arrow") { const [x1, y1, x2, y2] = prev.points; isValid = Math.hypot(x2 - x1, y2 - y1) > 2; }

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

    // Selected shapes pe color / stroke width / stroke style / opacity apply karo
    useEffect(() => {
        if (selectedIds.length === 0) return;
        const currentFill = isFillTransparent ? "" : fillColor;
        setShapes((current) =>
            current.map((shape) => {
                if (!selectedIds.includes(shape.id)) return shape;
                if (shape.type === "text") return { ...shape, fill: strokeColor, opacity };
                if (shape.type === "line" || shape.type === "path" || shape.type === "arrow") return { ...shape, stroke: strokeColor, strokeWidth, strokeStyle, opacity };
                return { ...shape, fill: currentFill, stroke: strokeColor, strokeWidth, strokeStyle, opacity };
            })
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fillColor, strokeColor, isFillTransparent, strokeWidth, strokeStyle, opacity]);

    const handleLayerAction = (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => {
        if (selectedIds.length === 0) return;
        setShapes(prev => {
            const sel = prev.filter(s => selectedIds.includes(s.id));
            const others = prev.filter(s => !selectedIds.includes(s.id));
            if (action === "bringToFront") return [...others, ...sel];
            if (action === "sendToBack") return [...sel, ...others];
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

    // --- MINIMAP LOGIC ---
    const minimapWidth = 200;
    const minimapHeight = 150;

    // Har shape ki position ke hisaab se minimap ka viewport nikalna
    const minimapBounds = useMemo(() => {
        if (shapes.length === 0) return { x: -500, y: -500, width: 1000, height: 1000 };

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        shapes.forEach(s => {
            // Shape ki approximate boundary nikalna
            if (s.type === "line" || s.type === "path" || s.type === "arrow") {
                for (let i = 0; i < s.points.length; i += 2) {
                    minX = Math.min(minX, s.points[i]!);
                    maxX = Math.max(maxX, s.points[i]!);
                    minY = Math.min(minY, s.points[i + 1]!);
                    maxY = Math.max(maxY, s.points[i + 1]!);
                }
            } else if (s.type === "circle") {
                minX = Math.min(minX, s.x - s.radius);
                maxX = Math.max(maxX, s.x + s.radius);
                minY = Math.min(minY, s.y - s.radius);
                maxY = Math.max(maxY, s.y + s.radius);
            } else if (s.type === "ellipse") {
                minX = Math.min(minX, s.x - s.radiusX);
                maxX = Math.max(maxX, s.x + s.radiusX);
                minY = Math.min(minY, s.y - s.radiusY);
                maxY = Math.max(maxY, s.y + s.radiusY);
            } else if (s.type === "rectangle") {
                minX = Math.min(minX, s.x);
                maxX = Math.max(maxX, s.x + s.width);
                minY = Math.min(minY, s.y);
                maxY = Math.max(maxY, s.y + s.height);
            }
        });

        // Add padding
        return { x: minX - 100, y: minY - 100, width: (maxX - minX) + 200, height: (maxY - minY) + 200 };
    }, [shapes]);

    // Minimap scale calculate karna
    const miniScale = Math.min(minimapWidth / minimapBounds.width, minimapHeight / minimapBounds.height);
    const miniX = (minimapWidth - minimapBounds.width * miniScale) / 2 - minimapBounds.x * miniScale;
    const miniY = (minimapHeight - minimapBounds.height * miniScale) / 2 - minimapBounds.y * miniScale;

    // Main canvas ka viewport minimap pe dikhana
    const viewRect = {
        x: (0 - view.x) / view.scale,
        y: (0 - view.y) / view.scale,
        width: canvasSize.width / view.scale,
        height: canvasSize.height / view.scale
    };

    // Minimap pe click karke wahan pan karne ke liye
    const handleMiniMapDrag = (e: any) => {
        const stage = e.target.getStage();
        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        // Minimap coordinates ko world coordinates mein convert karna
        const worldX = (pointer.x - miniX) / miniScale;
        const worldY = (pointer.y - miniY) / miniScale;

        // Main canvas ko wahan center karna
        setView((v) => ({
            ...v,
            x: canvasSize.width / 2 - worldX * v.scale,
            y: canvasSize.height / 2 - worldY * v.scale
        }));
    };

    return (
        <div
            ref={containerRef}
            onDoubleClick={handleDoubleClick}
            className={`editor-canvas ${tool === "hand" ? "pan-mode" : tool === "eraser" ? "eraser-mode" : ["rectangle", "circle", "line", "pen", "ellipse", "text", "arrow"].includes(tool) ? "draw-mode" : ""}`}
            style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}
        >
            {canvasSize.width > 0 && canvasSize.height > 0 && (
                <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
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
                                    opacity: (shape as any).opacity ?? 1,
                                };

                                if (shape.type === "rectangle")
                                    return <Rect key={shape.id} {...commonProps} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} rotation={shape.rotation || 0} />;

                                if (shape.type === "circle")
                                    return <KonvaEllipse key={shape.id} {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radius} radiusY={shape.radius} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                                if (shape.type === "ellipse")
                                    return <KonvaEllipse key={shape.id} {...commonProps} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill || HIT_FILL} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" rotation={shape.rotation || 0} />;

                                if (shape.type === "path")
                                    return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} rotation={shape.rotation || 0} />;

                                if (shape.type === "arrow")
                                    return <Arrow key={shape.id} {...commonProps} x={0} y={0} points={shape.points} strokeWidth={shape.strokeWidth} dash={getDash(shape.strokeStyle)} rotation={shape.rotation || 0} fill={shape.stroke} />;

                                if (shape.type === "text") {
                                    const fontSize = shape.fontSize || 20;
                                    // Width measureText se aati hai (max width tak), us se zyada hone par word-wrap
                                    const m = measureText(shape.text, fontSize);
                                    return (
                                        <KonvaText
                                            key={shape.id}
                                            {...commonProps}
                                            x={shape.x}
                                            y={shape.y}
                                            width={m.width}
                                            wrap="word"
                                            text={shape.text}
                                            fontSize={fontSize}
                                            fontFamily="sans-serif"
                                            fill={shape.fill || "#000000"}
                                            stroke={undefined}
                                            rotation={shape.rotation || 0}
                                            visible={editingText?.id !== shape.id}
                                        />
                                    );
                                }

                                return <KonvaLine key={shape.id} {...commonProps} x={0} y={0} points={(shape as any).points} strokeWidth={(shape as any).strokeWidth} dash={getDash((shape as any).strokeStyle)} lineCap="round" lineJoin="round" rotation={(shape as any).rotation || 0} />;
                            })}

                            {draftShape && (() => {
                                const draftProps = { opacity: (draftShape as any).opacity ?? 1 };
                                if (draftShape.type === "rectangle") return <Rect {...draftProps} x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" cornerRadius={8} perfectDrawEnabled={false} />;
                                if (draftShape.type === "circle") return <KonvaCircle {...draftProps} x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                                if (draftShape.type === "ellipse") return <KonvaEllipse {...draftProps} x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill || HIT_FILL} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                                if (draftShape.type === "path") return <KonvaLine {...draftProps} x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" tension={0.5} perfectDrawEnabled={false} />;
                                if (draftShape.type === "line") return <KonvaLine {...draftProps} x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} />;
                                if (draftShape.type === "arrow") return <Arrow {...draftProps} x={0} y={0} points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} dash={getDash(draftShape.strokeStyle)} lineCap="round" lineJoin="round" perfectDrawEnabled={false} fill={draftShape.stroke} />;
                                return null;
                            })()}

                            {selectionBox && (
                                <Rect x={selectionBox.x} y={selectionBox.y} width={selectionBox.width} height={selectionBox.height} fill="rgba(82, 104, 217, 0.1)" stroke="#5268d9" strokeWidth={1 / view.scale} perfectDrawEnabled={false} />
                            )}
                        </Layer>
                    </Stage>

                    {/* MINIMAP */}
                    <div style={{
                        position: "absolute",
                        bottom: "80px",
                        right: "24px",
                        width: minimapWidth,
                        height: minimapHeight,
                        background: "#fff",
                        border: "1px solid #e8e9ed",
                        borderRadius: "8px",
                        overflow: "hidden",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        zIndex: 100,
                        opacity: 0.95,
                        cursor: "grab"
                    }}>
                        <Stage
                            width={minimapWidth}
                            height={minimapHeight}
                            scaleX={miniScale}
                            scaleY={miniScale}
                            x={miniX}
                            y={miniY}
                            onMouseDown={handleMiniMapDrag}
                            onMouseMove={(e) => {
                                // Agar mouse button dabaya hua hai (dragging), tabhi move kare
                                if (e.evt.buttons === 1) handleMiniMapDrag(e);
                            }}
                            onTouchMove={handleMiniMapDrag}
                        >
                            <Layer>
                                {shapes.map(s => {
                                    // Minimap me shapes ko thoda dark aur visible dikhaya hai
                                    const common = {
                                        id: s.id,
                                        stroke: s.stroke || "#94a3b8",
                                        strokeWidth: 2,
                                        fill: (s as any).fill || "#cbd5e1",
                                        opacity: (s as any).opacity ?? 1
                                    };
                                    if (s.type === "rectangle") return <Rect key={s.id} {...common} x={s.x} y={s.y} width={s.width} height={s.height} />;
                                    if (s.type === "circle") return <KonvaEllipse key={s.id} {...common} x={s.x} y={s.y} radiusX={s.radius} radiusY={s.radius} />;
                                    if (s.type === "ellipse") return <KonvaEllipse key={s.id} {...common} x={s.x} y={s.y} radiusX={s.radiusX} radiusY={s.radiusY} />;
                                    if (s.type === "line" || s.type === "path") return <KonvaLine key={s.id} {...common} points={(s as any).points} stroke={s.stroke || "#94a3b8"} />;
                                    if (s.type === "arrow") return <Arrow key={s.id} {...common} points={(s as any).points} fill={s.stroke || "#94a3b8"} />;
                                    if (s.type === "text") return <KonvaText key={s.id} {...common} x={s.x} y={s.y} text={s.text} fontSize={s.fontSize} fill={s.fill || "#94a3b8"} />;
                                    return null;
                                })}

                                {/* Viewport box jo batata hai tu kahan dekh raha hai */}
                                <Rect
                                    name="viewport-box"
                                    x={viewRect.x}
                                    y={viewRect.y}
                                    width={viewRect.width}
                                    height={viewRect.height}
                                    fill="rgba(79, 107, 237, 0.2)" // Thoda dark fill
                                    stroke="#4f6bed"
                                    strokeWidth={2 / miniScale}
                                />
                            </Layer>
                        </Stage>
                    </div>

                    {tool === "select" && (
                        <SelectionOverlay key={selectedIds.join()} stageRef={stageRef} view={view} width={canvasSize.width} height={canvasSize.height} shapes={selected} setShapes={setShapes} />
                    )}

                    {/* Floating Zoom Controls */}
                    <div style={{ position: "absolute", bottom: "24px", right: "24px", display: "flex", alignItems: "center", gap: "4px", background: "#fff", borderRadius: "8px", padding: "4px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", border: "1px solid #e8e9ed", zIndex: 100 }}>
                        <button onClick={handleZoomOut} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "6px", fontSize: "18px", fontWeight: "bold", color: "#626875" }}>−</button>
                        <button onClick={handleResetZoom} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "6px", fontSize: "12px", fontWeight: 600, color: "#626875", minWidth: "45px" }}>{Math.round(view.scale * 100)}%</button>
                        <button onClick={handleZoomIn} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "6px", fontSize: "18px", fontWeight: "bold", color: "#626875" }}>+</button>
                        <div style={{ width: "1px", height: "20px", background: "#e8e9ed", margin: "0 4px" }} />
                        <button onClick={handleFitToScreen} title="Fit to Screen" style={{ border: "none", background: "transparent", cursor: "pointer", padding: "6px" }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#626875" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
                            </svg>
                        </button>
                    </div>

                    {editingText && (
                        <textarea
                            ref={textareaRef}
                            value={editingText.value}
                            onChange={(e) => setEditingText({ ...editingText, value: e.target.value })}
                            onBlur={commitText}
                            onKeyDown={(e) => {
                                e.stopPropagation(); // typing ke time global shortcuts na chalein
                                if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
                                    commitText();
                                }
                            }}
                            style={(() => {
                                const fs = editingText.fontSize || 20;
                                // Konva text jaisa hi size, trailing newline ke liye bhi sahi height
                                const size = measureText(editingText.value || " ", fs);
                                const atMax = size.width >= getMaxTextWidth(fs) - 1;
                                return {
                                    position: "absolute",
                                    left: editingText.x * view.scale + view.x,
                                    top: editingText.y * view.scale + view.y,
                                    // Max width pe pahunchne ke baad exact wahi width, taaki wrap Konva text jaisa ho
                                    width: (atMax ? size.width : size.width + fs) * view.scale + "px",
                                    height: size.height * view.scale + "px",
                                    background: "transparent",
                                    border: "1.5px dashed #4f6bed",
                                    outline: "none",
                                    resize: "none",
                                    overflow: "hidden",
                                    whiteSpace: "pre-wrap",
                                    overflowWrap: "anywhere",
                                    boxSizing: "content-box",
                                    fontFamily: "sans-serif",
                                    fontSize: `${fs * view.scale}px`,
                                    color: editingText.fill || strokeColor,
                                    padding: "0",
                                    margin: "0",
                                    lineHeight: 1, // Konva Text ke default lineHeight se match
                                    zIndex: 9999,
                                } as React.CSSProperties;
                            })()}
                        />
                    )}
                </div>
            )}
        </div>
    );
}
