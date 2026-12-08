import { useState, useRef, useEffect, useCallback } from "react";
import { WhiteboardCanvas } from "./WhiteboardCanvas";
import { WhiteboardToolbar } from "./WhiteboardToolbar";
import { CanvasShape, ViewState } from "./types";
import "./WhiteboardEditor.css";

interface WhiteboardEditorProps {
    boardId: string;
    onHistoryChange?: (canUndo: boolean, canRedo: boolean, undo: () => void, redo: () => void) => void;
    onSaveStatusChange?: (isSaving: boolean) => void; // <-- YEH ADD KAR
}

export function WhiteboardEditor({ boardId, onHistoryChange, onSaveStatusChange }: WhiteboardEditorProps) {
    // LocalStorage se load karne ke liye
    const [shapes, setShapes] = useState<CanvasShape[]>(() => {
        try {
            const saved = localStorage.getItem(`board_content_${boardId}`);
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    });
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 });
    const [tool, setTool] = useState("select");

    // Appearance states
    const [activeColorPicker, setActiveColorPicker] = useState<"stroke" | "fill" | null>(null);
    const [fillColor, setFillColor] = useState("");
    const [strokeColor, setStrokeColor] = useState("#1e1e1e");
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [strokeStyle, setStrokeStyle] = useState("solid");
    const [isFillTransparent, setIsFillTransparent] = useState(true);
    const [opacity, setOpacity] = useState(1);
    const [showAppearance, setShowAppearance] = useState(false);

    // --- HISTORY LOGIC ---
    const [history, setHistory] = useState<CanvasShape[][]>([[]]);
    const [historyPointer, setHistoryPointer] = useState(0);
    const isUndoRedoRef = useRef(false);
    const historyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const updateShapesWithHistory = useCallback((newShapesOrFn: CanvasShape[] | ((prev: CanvasShape[]) => CanvasShape[])) => {
        setShapes((prev) => {
            const next = typeof newShapesOrFn === "function" ? newShapesOrFn(prev) : newShapesOrFn;
            if (!isUndoRedoRef.current) {
                if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
                historyTimeoutRef.current = setTimeout(() => {
                    setHistory((h) => {
                        const current = h[historyPointer];
                        if (JSON.stringify(current) === JSON.stringify(next)) return h;
                        const newHist = h.slice(0, historyPointer + 1);
                        newHist.push(next);
                        if (newHist.length > 50) newHist.shift();
                        return newHist;
                    });
                    setHistoryPointer((p) => Math.min(p + 1, 49));
                }, 300);
            }
            isUndoRedoRef.current = false;
            return next;
        });
    }, [historyPointer]);

    // Ref to track save timeout
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Auto-save effect
    useEffect(() => {
        if (!boardId) return;

        onSaveStatusChange?.(true); // "Saving..." trigger
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

        saveTimeoutRef.current = setTimeout(() => {
            localStorage.setItem(`board_content_${boardId}`, JSON.stringify(shapes));
            onSaveStatusChange?.(false); // "Saved" trigger
        }, 800);

        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [shapes, boardId, onSaveStatusChange]);

    const undo = useCallback(() => {
        if (historyPointer > 0) {
            if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
            isUndoRedoRef.current = true;
            const prevShapes = history[historyPointer - 1];
            if (prevShapes) {
                setShapes(prevShapes);
                setHistoryPointer(historyPointer - 1);
                setSelectedIds([]);
            }
        }
    }, [history, historyPointer]);

    const redo = useCallback(() => {
        if (historyPointer < history.length - 1) {
            if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
            isUndoRedoRef.current = true;
            const nextShapes = history[historyPointer + 1];
            if (nextShapes) {
                setShapes(nextShapes);
                setHistoryPointer(historyPointer + 1);
                setSelectedIds([]);
            }
        }
    }, [history, historyPointer]);

    useEffect(() => {
        if (onHistoryChange) {
            onHistoryChange(historyPointer > 0, historyPointer < history.length - 1, undo, redo);
        }
    }, [historyPointer, history.length, undo, redo, onHistoryChange]);

    // --- CLIPBOARD (COPY/PASTE/DUPLICATE) ---
    const clipboardRef = useRef<CanvasShape[]>([]);

    const getShiftedShape = (s: CanvasShape): CanvasShape => {
        const newId = crypto.randomUUID();
        if (s.type === "line" || s.type === "path" || s.type === "arrow") {
            const shift = 20;
            const newPoints = s.points.map((p) => p + shift);
            return { ...s, id: newId, points: newPoints } as CanvasShape;
        }
        return { ...s, id: newId, x: s.x + 20, y: s.y + 20 } as CanvasShape;
    };

    const copySelection = useCallback(() => {
        if (selectedIds.length === 0) return;
        clipboardRef.current = shapes.filter(s => selectedIds.includes(s.id));
    }, [selectedIds, shapes]);

    const pasteClipboard = useCallback(() => {
        if (clipboardRef.current.length === 0) return;
        const newShapes = clipboardRef.current.map(getShiftedShape);
        updateShapesWithHistory(prev => [...prev, ...newShapes]);
        setSelectedIds(newShapes.map(s => s.id));
    }, [updateShapesWithHistory]);

    const duplicateSelection = useCallback(() => {
        if (selectedIds.length === 0) return;
        const newShapes = shapes.filter(s => selectedIds.includes(s.id)).map(getShiftedShape);
        updateShapesWithHistory(prev => [...prev, ...newShapes]);
        setSelectedIds(newShapes.map(s => s.id));
    }, [selectedIds, shapes, updateShapesWithHistory]);

    // --- KEYBOARD SHORTCUTS ---
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === "TEXTAREA" || tag === "INPUT") return;

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
                e.preventDefault();
                if (e.shiftKey) redo();
                else undo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
                e.preventDefault();
                redo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
                e.preventDefault();
                copySelection();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
                e.preventDefault();
                pasteClipboard();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
                e.preventDefault();
                duplicateSelection();
            }

            // --- YAHAN SE NAYA CODE ADD KAR ---
            // Tool Shortcuts (V, H, R, etc.)
            if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                const key = e.key.toLowerCase();
                const toolMap: Record<string, string> = {
                    v: "select",
                    h: "hand",
                    r: "rectangle",
                    c: "circle",
                    l: "line",
                    a: "arrow",
                    o: "ellipse",
                    p: "pen",
                    e: "eraser",
                    t: "text"
                };
                if (toolMap[key]) {
                    setTool(toolMap[key]);
                    return;
                }
            }
            // --- NAYA CODE KHATAM ---

            if (e.key === "Escape") {
                setSelectedIds([]);
                setTool("select");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [undo, redo, copySelection, pasteClipboard, duplicateSelection]);

    const handleLayerAction = (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => {
        if (selectedIds.length === 0) return;
        updateShapesWithHistory(prev => {
            const sel = prev.filter(s => selectedIds.includes(s.id));
            const others = prev.filter(s => !selectedIds.includes(s.id));
            if (action === "bringToFront") return [...others, ...sel];
            if (action === "sendToBack") return [...sel, ...others];
            const next = [...prev];
            if (action === "sendBackward") {
                for (let i = 1; i < next.length; i++) {
                    const curr = next[i], above = next[i - 1];
                    if (curr && above && selectedIds.includes(curr.id) && !selectedIds.includes(above.id)) {
                        next[i] = above; next[i - 1] = curr;
                    }
                }
            } else if (action === "bringForward") {
                for (let i = next.length - 2; i >= 0; i--) {
                    const curr = next[i], below = next[i + 1];
                    if (curr && below && selectedIds.includes(curr.id) && !selectedIds.includes(below.id)) {
                        next[i] = below; next[i + 1] = curr;
                    }
                }
            }
            return next;
        });
    };

    const handleDelete = () => {
        if (selectedIds.length === 0) return;
        updateShapesWithHistory(prev => prev.filter(s => !selectedIds.includes(s.id)));
        setSelectedIds([]);
    };

    const state = {
        tool, setTool, activeColorPicker, setActiveColorPicker,
        fillColor, setFillColor, strokeColor, setStrokeColor,
        strokeWidth, setStrokeWidth, strokeStyle, setStrokeStyle,
        isFillTransparent, setIsFillTransparent, opacity, setOpacity,
        showAppearance, setShowAppearance
    };

    return (
        <div className="editor-layout" style={{ display: "flex", height: "100%", width: "100%", overflow: "hidden" }}>
            <WhiteboardToolbar
                state={state}
                selectedIds={selectedIds}
                onLayerAction={handleLayerAction}
                onDelete={handleDelete}
            />
            <div style={{ flex: 1, position: "relative", overflow: "hidden", height: "100%", minHeight: 0 }}>
                <WhiteboardCanvas
                    view={view}
                    setView={setView}
                    shapes={shapes}
                    setShapes={updateShapesWithHistory}
                    tool={tool}
                    fillColor={fillColor}
                    strokeColor={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeStyle={strokeStyle}
                    isFillTransparent={isFillTransparent}
                    opacity={opacity}
                    selectedIds={selectedIds}
                    setSelectedIds={setSelectedIds}
                    onLayerAction={handleLayerAction}
                />
            </div>
        </div>
    );
}

export default WhiteboardEditor;
