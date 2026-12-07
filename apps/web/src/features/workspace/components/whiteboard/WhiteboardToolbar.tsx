import { MousePointer2, Hand, Square, Circle, CircleDashed, Minus, MoveRight, Pencil, Type, Palette, Eraser, Trash2 } from "lucide-react";
import { AppearancePanel } from "./AppearancePanel";

interface WhiteboardToolbarProps {
    state: any;
    selectedIds: string[];
    onLayerAction: (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => void;
    onDelete: () => void;
}

export function WhiteboardToolbar({ state, selectedIds, onLayerAction, onDelete }: WhiteboardToolbarProps) {
    const tools = [
        { id: "select", label: "Select", icon: MousePointer2, shortcut: "V" },
        { id: "hand", label: "Pan", icon: Hand, shortcut: "H" },
        { id: "rectangle", label: "Rectangle", icon: Square, shortcut: "R" },
        { id: "circle", label: "Circle", icon: Circle, shortcut: "C" },
        { id: "line", label: "Line", icon: Minus, shortcut: "L" },
        { id: "arrow", label: "Arrow", icon: MoveRight, shortcut: "A" },
        { id: "ellipse", label: "Ellipse", icon: CircleDashed, shortcut: "O" },
        { id: "pen", label: "Draw", icon: Pencil, shortcut: "P" },
        { id: "eraser", label: "Eraser", icon: Eraser, shortcut: "E" },
        { id: "text", label: "Text", icon: Type, shortcut: "T" },
    ];

    return (
        <aside className="editor-toolbar">
            {tools.map(({ id, label, icon: Icon, shortcut }) => (
                <button
                    key={id}
                    title={`${label} (${shortcut})`}
                    className={`editor-tool ${state.tool === id ? "active" : ""}`}
                    onClick={() => state.setTool(id)}
                    style={{ position: "relative" }}
                >
                    <Icon size={20} />
                    <span
                        style={{
                            position: "absolute",
                            bottom: 4,
                            right: 6,
                            fontSize: "9px",
                            fontWeight: 600,
                            color: state.tool === id ? "#4f6bed" : "#9297a1",
                            opacity: state.tool === id ? 1 : 0.6,
                            pointerEvents: "none",
                        }}
                    >
                        {shortcut}
                    </span>
                </button>
            ))}

            <div className="toolbar-divider" />

            <button
                className={`editor-tool ${state.showAppearance ? "active" : ""}`}
                title="Appearance Settings"
                onClick={() => state.setShowAppearance((prev: boolean) => !prev)}
            >
                <Palette size={20} />
            </button>

            <button
                onClick={onDelete}
                disabled={!selectedIds || selectedIds.length === 0}
                className="editor-tool"
                title="Delete (Del)"
                style={{
                    opacity: (!selectedIds || selectedIds.length === 0) ? 0.4 : 1,
                    cursor: (!selectedIds || selectedIds.length === 0) ? "not-allowed" : "pointer",
                    color: "#ef4444"
                }}
            >
                <Trash2 size={20} />
            </button>

            {state.showAppearance && (
                <AppearancePanel
                    {...state}
                    selectedIds={selectedIds}
                    onLayerAction={onLayerAction}
                />
            )}
        </aside>
    );
}