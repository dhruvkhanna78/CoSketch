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
        { id: "select", label: "Select", icon: MousePointer2 },
        { id: "hand", label: "Pan", icon: Hand },
        { id: "rectangle", label: "Rectangle", icon: Square },
        { id: "circle", label: "Circle", icon: Circle },
        { id: "line", label: "Line", icon: Minus },
        { id: "arrow", label: "Arrow", icon: MoveRight },
        { id: "ellipse", label: "Ellipse", icon: CircleDashed },
        { id: "pen", label: "Draw", icon: Pencil },
        { id: "eraser", label: "Eraser", icon: Eraser },
        { id: "text", label: "Text", icon: Type },
    ];

    return (
        <aside className="editor-toolbar">
            {tools.map(({ id, label, icon: Icon }) => (
                <button
                    key={id}
                    title={label}
                    className={`editor-tool ${state.tool === id ? "active" : ""}`}
                    onClick={() => state.setTool(id)}
                >
                    <Icon size={20} />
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