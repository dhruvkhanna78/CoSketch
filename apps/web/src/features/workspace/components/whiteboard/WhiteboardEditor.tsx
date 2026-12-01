import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stage, Layer, Rect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Line as KonvaLine } from "react-konva";
import "./WhiteboardEditor.css";
import { HexColorPicker, HexColorInput } from "react-colorful";
import {
    ArrowLeft,
    MousePointer2,
    Hand,
    Square,
    Circle,
    CircleDashed,
    Minus,
    Pencil,
    Type,
    Undo2,
    Redo2,
    ZoomIn,
    ZoomOut,
    Maximize,
    Palette,
    Pipette,
    Plus,
} from "lucide-react";

interface WhiteboardEditorProps {
    boardId: string;
}

interface CanvasPosition {
    x: number;
    y: number;
}
interface RectangleShape {
    id: string;
    type: "rectangle";
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
}
interface CircleShape {
    id: string;
    type: "circle";
    x: number;
    y: number;
    radius: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
}
interface EllipseShape {
    id: string;
    type: "ellipse";
    x: number;
    y: number;
    radiusX: number;
    radiusY: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
}
interface LineShape {
    id: string;
    type: "line";
    points: [number, number, number, number];
    stroke: string;
    strokeWidth: number;
}

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const ZOOM_FACTOR = 1.25;
type CanvasShape = RectangleShape | CircleShape | EllipseShape | LineShape;

const STROKE_COLORS = ["#1e1e1e", "#ef4444", "#22c55e", "#3b82f6", "#f59e0b"];
const BG_COLORS = ["#ffffff", "#fecaca", "#bbf7d0", "#bfdbfe", "#fef08a"];

// Native screen eyedropper helper
const pickColorFromScreen = async (onPick: (hex: string) => void): Promise<void> => {
    // @ts-expect-error - EyeDropper is not in TS's lib yet
    if (!window.EyeDropper) {
        alert("Screen color picking is not supported in this browser. Try Chrome or Edge.");
        return;
    }
    try {
        // @ts-expect-error - EyeDropper is not in TS's lib yet
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        onPick(result.sRGBHex);
    } catch {
        // User cancelled
    }
};

function WhiteboardEditor({ boardId }: WhiteboardEditorProps) {
    const navigate = useNavigate();

    // Appearance State
    const [activeColorPicker, setActiveColorPicker] = useState<"stroke" | "fill" | null>(null);
    const [isFillTransparent, setIsFillTransparent] = useState(false);
    const [fillColor, setFillColor] = useState("#ffffff");
    const [strokeColor, setStrokeColor] = useState("#1e1e1e");
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [strokeStyle, setStrokeStyle] = useState("solid");
    const [sloppiness, setSloppiness] = useState("normal");
    const [opacity, setOpacity] = useState(100);
    const [showAppearance, setShowAppearance] = useState(false);

    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const [shapes, setShapes] = useState<CanvasShape[]>([]);
    const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
    const [tool, setTool] = useState("select");
    const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    // Drawing refs
    const isDrawingRef = useRef(false);
    const startPointRef = useRef<CanvasPosition | null>(null);

    // Handle the physical mouse back / forward buttons.
    useEffect(() => {
        let cooldown = false;
        const handleMouseNav = (event: MouseEvent) => {
            if (event.button !== 3 && event.button !== 4) return;
            event.preventDefault();
            event.stopPropagation();
            if (cooldown) return;
            cooldown = true;
            window.setTimeout(() => { cooldown = false; }, 300);

            const onEditorRoute = window.location.pathname.startsWith("/board/");
            if (!onEditorRoute) return;

            if (event.button === 3) navigate(-1);
            else navigate(1);
        };
        window.addEventListener("mouseup", handleMouseNav);
        return () => window.removeEventListener("mouseup", handleMouseNav);
    }, [navigate]);

    // Measure container
    useEffect(() => {
        const container = canvasContainerRef.current;
        if (!container) return;
        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            setCanvasSize({
                width: entry.contentRect.width,
                height: entry.contentRect.height,
            });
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

    const handleZoomIn = () => {
        zoomAtPoint(view.scale * ZOOM_FACTOR, { x: canvasSize.width / 2, y: canvasSize.height / 2 });
    };

    const handleZoomOut = () => {
        zoomAtPoint(view.scale / ZOOM_FACTOR, { x: canvasSize.width / 2, y: canvasSize.height / 2 });
    };

    const handleResetView = () => setView({ scale: 1, x: 0, y: 0 });

    const toWorld = (p: CanvasPosition): CanvasPosition => ({
        x: (p.x - view.x) / view.scale,
        y: (p.y - view.y) / view.scale,
    });

    const handleMouseDown = (event: any) => {
        if (tool !== "rectangle" && tool !== "circle" && tool !== "ellipse" && tool !== "line") return;
        const stage = event.target.getStage();
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;

        const world = toWorld(pointer);
        isDrawingRef.current = true;
        startPointRef.current = world;

        if (tool === "rectangle") {
            setDraftShape({
                id: crypto.randomUUID(), type: "rectangle", x: world.x, y: world.y, width: 0, height: 0,
                fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth: strokeWidth,
            });
        } else if (tool === "line") {
            setDraftShape({
                id: crypto.randomUUID(), type: "line", points: [world.x, world.y, world.x, world.y],
                stroke: strokeColor, strokeWidth: strokeWidth,
            });
        } else if (tool === "ellipse") {
            setDraftShape({
                id: crypto.randomUUID(), type: "ellipse", x: world.x, y: world.y, radiusX: 0, radiusY: 0,
                fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth: strokeWidth,
            });
        } else {
            setDraftShape({
                id: crypto.randomUUID(), type: "circle", x: world.x, y: world.y, radius: 0,
                fill: isFillTransparent ? "transparent" : fillColor, stroke: strokeColor, strokeWidth: strokeWidth,
            });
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
            if (prev.type === "rectangle") {
                return { ...prev, x: Math.min(start.x, world.x), y: Math.min(start.y, world.y), width: Math.abs(world.x - start.x), height: Math.abs(world.y - start.y) };
            }
            if (prev.type === "circle") {
                return { ...prev, x: start.x, y: start.y, radius: Math.hypot(world.x - start.x, world.y - start.y) * 0.7 };
            }
            if (prev.type === "ellipse") {
                return { ...prev, x: (start.x + world.x) / 2, y: (start.y + world.y) / 2, radiusX: Math.abs(world.x - start.x) / 2, radiusY: Math.abs(world.y - start.y) / 2 };
            }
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
                else {
                    const [x1, y1, x2, y2] = prev.points;
                    isValid = Math.hypot(x2 - x1, y2 - y1) > 2;
                }
                if (isValid) setShapes((current) => [...current, prev]);
            }
            return null;
        });
    };

    useEffect(() => {
        window.addEventListener("mouseup", handleMouseUp);
        return () => window.removeEventListener("mouseup", handleMouseUp);
    }, []);

    const tools = [
        { id: "select", label: "Select", icon: MousePointer2 },
        { id: "hand", label: "Pan", icon: Hand },
        { id: "rectangle", label: "Rectangle", icon: Square },
        { id: "circle", label: "Circle", icon: Circle },
        { id: "line", label: "Line", icon: Minus },
        { id: "ellipse", label: "Ellipse", icon: CircleDashed },
        { id: "pen", label: "Draw", icon: Pencil },
        { id: "text", label: "Text", icon: Type },
    ];

    return (
        <div className="editor">
            <header className="editor-header">
                <div className="editor-header-left">
                    <button className="editor-icon-button" title="Back to dashboard" onClick={() => navigate("/")}>
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <strong>Untitled board</strong>
                        <span className="editor-board-status">Board ID: {boardId}</span>
                    </div>
                </div>

                <div className="editor-header-right">
                    <button className="editor-icon-button" title="Undo"><Undo2 size={19} /></button>
                    <button className="editor-icon-button" title="Redo"><Redo2 size={19} /></button>
                    <span className="editor-save-status">All changes saved</span>
                </div>
            </header>

            <main className="editor-main">
                <aside className="editor-toolbar">
                    {tools.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            title={label}
                            className={`editor-tool ${tool === id ? "active" : ""}`}
                            onClick={() => setTool(id)}
                        >
                            <Icon size={20} />
                        </button>
                    ))}

                    <div className="toolbar-divider" />

                    <button
                        className={`editor-tool ${showAppearance ? "active" : ""}`}
                        title="Appearance Settings"
                        onClick={() => setShowAppearance((prev) => !prev)}
                    >
                        <Palette size={20} />
                    </button>

                    {showAppearance && (
                        <div className="appearance-panel">

                            {/* STROKE */}
                            <div className="appearance-section">
                                <span className="appearance-label">Stroke</span>
                                <div className="color-swatches">

                                    {/* Rainbow Add Button */}
                                    <div className="color-picker-wrapper">
                                        <button
                                            className={`swatch rainbow-swatch ${activeColorPicker === "stroke" ? "active" : ""}`}
                                            title="Add custom color"
                                            onClick={() => setActiveColorPicker(prev => prev === "stroke" ? null : "stroke")}
                                        >
                                            <Plus size={14} color="#000" strokeWidth={3} />
                                        </button>

                                        {activeColorPicker === "stroke" && (
                                            <div className="color-picker-popover">
                                                <HexColorPicker color={strokeColor} onChange={setStrokeColor} />
                                                <div className="color-picker-input">
                                                    <span>HEX</span>
                                                    <HexColorInput color={strokeColor} onChange={setStrokeColor} prefixed />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Eyedropper */}
                                    <button
                                        className="swatch eyedropper-swatch"
                                        title="Pick color from screen"
                                        onClick={() => pickColorFromScreen(setStrokeColor)}
                                    >
                                        <Pipette size={16} color="#333" />
                                    </button>

                                    {/* Presets */}
                                    {STROKE_COLORS.map((color) => (
                                        <button
                                            key={color}
                                            className={`swatch ${strokeColor === color ? "active" : ""}`}
                                            style={{ backgroundColor: color }}
                                            onClick={() => setStrokeColor(color)}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* BACKGROUND */}
                            <div className="appearance-section">
                                <span className="appearance-label">Background</span>
                                <div className="color-swatches">

                                    {/* Rainbow Add Button */}
                                    <div className="color-picker-wrapper">
                                        <button
                                            className={`swatch rainbow-swatch ${activeColorPicker === "fill" ? "active" : ""}`}
                                            title="Add custom color"
                                            onClick={() => setActiveColorPicker(prev => prev === "fill" ? null : "fill")}
                                        >
                                            <Plus size={14} color="#000" strokeWidth={3} />
                                        </button>

                                        {activeColorPicker === "fill" && (
                                            <div className="color-picker-popover">
                                                <HexColorPicker
                                                    color={fillColor}
                                                    onChange={(val) => { setFillColor(val); setIsFillTransparent(false); }}
                                                />
                                                <div className="color-picker-input">
                                                    <span>HEX</span>
                                                    <HexColorInput
                                                        color={fillColor}
                                                        onChange={(val) => { setFillColor(val); setIsFillTransparent(false); }}
                                                        prefixed
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Eyedropper */}
                                    <button
                                        className="swatch eyedropper-swatch"
                                        title="Pick color from screen"
                                        onClick={() => pickColorFromScreen((hex) => { setFillColor(hex); setIsFillTransparent(false); })}
                                    >
                                        <Pipette size={16} color="#333" />
                                    </button>

                                    {/* Presets */}
                                    {BG_COLORS.map((color) => (
                                        <button
                                            key={color}
                                            className={`swatch ${!isFillTransparent && fillColor === color ? "active" : ""}`}
                                            style={{ backgroundColor: color }}
                                            onClick={() => {
                                                setFillColor(color);
                                                setIsFillTransparent(false);
                                            }}
                                        />
                                    ))}

                                    {/* Transparent Toggle */}
                                    <button
                                        className={`swatch checkerboard ${isFillTransparent ? "active" : ""}`}
                                        title="Transparent"
                                        onClick={() => setIsFillTransparent(true)}
                                    />
                                </div>
                            </div>

                            {/* STROKE WIDTH */}
                            <div className="appearance-section">
                                <span className="appearance-label">Stroke width</span>
                                <div className="button-group">
                                    <button className={`icon-toggle ${strokeWidth === 1 ? "active" : ""}`} onClick={() => setStrokeWidth(1)}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${strokeWidth === 2 ? "active" : ""}`} onClick={() => setStrokeWidth(2)}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${strokeWidth === 4 ? "active" : ""}`} onClick={() => setStrokeWidth(4)}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
                                    </button>
                                </div>
                            </div>

                            {/* STROKE STYLE */}
                            <div className="appearance-section">
                                <span className="appearance-label">Stroke style</span>
                                <div className="button-group">
                                    <button className={`icon-toggle ${strokeStyle === "solid" ? "active" : ""}`} onClick={() => setStrokeStyle("solid")}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${strokeStyle === "dashed" ? "active" : ""}`} onClick={() => setStrokeStyle("dashed")}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h2m2 0h2m2 0h2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${strokeStyle === "dotted" ? "active" : ""}`} onClick={() => setStrokeStyle("dotted")}>
                                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h.5m2 0h.5m2 0h.5m2 0h.5m2 0h.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                                    </button>
                                </div>
                            </div>

                            {/* SLOPPINESS */}
                            <div className="appearance-section">
                                <span className="appearance-label">Sloppiness</span>
                                <div className="button-group">
                                    <button className={`icon-toggle ${sloppiness === "architect" ? "active" : ""}`} onClick={() => setSloppiness("architect")}>
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 12c2-2 4-8 6-8s4 6 6 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${sloppiness === "normal" ? "active" : ""}`} onClick={() => setSloppiness("normal")}>
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 12c1-4 5-8 7-6s-1 6 5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                                    </button>
                                    <button className={`icon-toggle ${sloppiness === "artist" ? "active" : ""}`} onClick={() => setSloppiness("artist")}>
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 12c0-4 6-8 8-6s-4 6 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                                    </button>
                                </div>
                            </div>

                            {/* OPACITY */}
                            <div className="appearance-section">
                                <span className="appearance-label">Opacity</span>
                                <div className="slider-container">
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={opacity}
                                        onChange={(e) => setOpacity(Number(e.target.value))}
                                        className="opacity-slider"
                                        style={{ background: `linear-gradient(to right, #5b21b6 ${opacity}%, #e2e8f0 ${opacity}%)` }}
                                    />
                                    <div className="slider-labels">
                                        <span>0</span>
                                        <span>{opacity}</span>
                                    </div>
                                </div>
                            </div>

                            {/* LAYERS */}
                            <div className="appearance-section">
                                <span className="appearance-label">Layers</span>
                                <div className="button-group">
                                    <button className="icon-toggle">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 12V4M8 12l-3-3M8 12l3-3M3 15h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    </button>
                                    <button className="icon-toggle">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 12V4M8 12l-3-3M8 12l3-3M3 15h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    </button>
                                    <button className="icon-toggle">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 4v8M8 4L5 7M8 4l3 3M3 15h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    </button>
                                    <button className="icon-toggle">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 4v8M8 4L5 7M8 4l3 3M3 1h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </aside>

                <section className="editor-canvas-area">
                    <div
                        ref={canvasContainerRef}
                        className={`editor-canvas ${tool === "hand" ? "pan-mode" : tool === "rectangle" || tool === "circle" || tool === "line" || tool === "pen" || tool === "ellipse" ? "draw-mode" : ""}`}
                    >
                        {canvasSize.width > 0 && canvasSize.height > 0 && (
                            <Stage
                                width={canvasSize.width}
                                height={canvasSize.height}
                                scaleX={view.scale}
                                scaleY={view.scale}
                                x={view.x}
                                y={view.y}
                                draggable={tool === "hand"}
                                onDragMove={(event) => setView((v) => ({ ...v, x: event.target.x(), y: event.target.y() }))}
                                onWheel={handleWheel}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                            >
                                <Layer>
                                    {shapes.map((shape) => {
                                        if (shape.type === "rectangle") {
                                            return <Rect key={shape.id} x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} cornerRadius={8} />;
                                        }
                                        if (shape.type === "circle") {
                                            return <KonvaCircle key={shape.id} x={shape.x} y={shape.y} radius={shape.radius} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
                                        }
                                        if (shape.type === "ellipse") {
                                            return <KonvaEllipse key={shape.id} x={shape.x} y={shape.y} radiusX={shape.radiusX} radiusY={shape.radiusY} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
                                        }
                                        return <KonvaLine key={shape.id} points={shape.points} stroke={shape.stroke} strokeWidth={shape.strokeWidth} lineCap="round" lineJoin="round" />;
                                    })}

                                    {draftShape && (() => {
                                        if (draftShape.type === "rectangle") {
                                            return <Rect x={draftShape.x} y={draftShape.y} width={draftShape.width} height={draftShape.height} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} cornerRadius={8} />;
                                        }
                                        if (draftShape.type === "circle") {
                                            return <KonvaCircle x={draftShape.x} y={draftShape.y} radius={draftShape.radius} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} />;
                                        }
                                        if (draftShape.type === "ellipse") {
                                            return <KonvaEllipse x={draftShape.x} y={draftShape.y} radiusX={draftShape.radiusX} radiusY={draftShape.radiusY} fill={draftShape.fill} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} />;
                                        }
                                        return <KonvaLine points={draftShape.points} stroke={draftShape.stroke} strokeWidth={draftShape.strokeWidth} lineCap="round" lineJoin="round" />;
                                    })()}
                                </Layer>
                            </Stage>
                        )}
                    </div>

                    <div className="editor-zoom-controls">
                        <button className="editor-icon-button" onClick={handleZoomOut} title="Zoom out"><ZoomOut size={18} /></button>
                        <span>{Math.round(view.scale * 100)}%</span>
                        <button className="editor-icon-button" onClick={handleZoomIn} title="Zoom in"><ZoomIn size={18} /></button>
                        <button className="editor-icon-button" onClick={handleResetView} title="Reset view"><Maximize size={17} /></button>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default WhiteboardEditor;