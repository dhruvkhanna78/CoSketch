import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Undo2, Redo2 } from "lucide-react";
// Make sure to import named or default based on how WhiteboardEditor is exported
import { WhiteboardEditor } from "../components/whiteboard/WhiteboardEditor";

function BoardPage() {
    const { boardId } = useParams();
    const navigate = useNavigate();

    // Board Name State
    const [boardName, setBoardName] = useState("Untitled board");
    const [isEditingName, setIsEditingName] = useState(false);

    // History controls state
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [undoFn, setUndoFn] = useState<() => void>(() => { });
    const [redoFn, setRedoFn] = useState<() => void>(() => { });

    useEffect(() => {
        let cooldown = false;
        const handleMouseNav = (event: MouseEvent) => {
            if (event.button !== 3 && event.button !== 4) return;
            event.preventDefault();
            event.stopPropagation();
            if (cooldown) return;
            cooldown = true;
            window.setTimeout(() => { cooldown = false; }, 300);
            if (window.location.pathname.startsWith("/board/")) {
                if (event.button === 3) navigate(-1);
                else navigate(1);
            }
        };
        window.addEventListener("mouseup", handleMouseNav);
        return () => window.removeEventListener("mouseup", handleMouseNav);
    }, [navigate]);

    // Title save logic (handles empty state)
    const handleNameSave = () => {
        if (!boardName.trim()) {
            setBoardName("Untitled board");
        }
        setIsEditingName(false);
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
            {/* Top Bar */}
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "12px 24px", background: "#fff", borderBottom: "1px solid #e8e9ed"
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <button
                        onClick={() => navigate("/")}
                        style={{ border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", color: "#626875" }}
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div style={{ width: "1px", height: "24px", background: "#e8e9ed" }} />

                    {/* Board Name Inline Edit (Fixed Layout) */}
                    <div style={{ position: "relative" }}>
                        <strong
                            onClick={() => setIsEditingName(true)}
                            style={{
                                display: "block",
                                fontSize: "14px",
                                fontWeight: 600,
                                color: "#202124",
                                cursor: "text",
                                visibility: isEditingName ? "hidden" : "visible",
                                minWidth: "100px" // Ensures it stays clickable even if empty
                            }}
                            title="Click to rename"
                        >
                            {boardName || "Untitled board"}
                        </strong>

                        {isEditingName && (
                            <input
                                autoFocus
                                value={boardName}
                                onChange={(e) => setBoardName(e.target.value)}
                                onBlur={handleNameSave}
                                onKeyDown={(e) => { if (e.key === "Enter") handleNameSave(); }}
                                style={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    width: "100%",
                                    height: "100%",
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    color: "#202124",
                                    border: "1px solid #4f6bed",
                                    borderRadius: "4px",
                                    outline: "none",
                                    padding: "0 4px",
                                    margin: 0,
                                    background: "#fff",
                                    boxSizing: "border-box"
                                }}
                            />
                        )}
                        <span style={{ display: "block", marginTop: "3px", color: "#9297a1", fontSize: "11px" }}>Board ID: {boardId}</span>
                    </div>
                </div>

                {/* Right Side (Undo/Redo) */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <button
                        className="editor-icon-button" title="Undo" onClick={undoFn} disabled={!canUndo}
                        style={{ opacity: !canUndo ? 0.4 : 1, cursor: !canUndo ? "not-allowed" : "pointer", border: "none", background: "transparent" }}
                    >
                        <Undo2 size={19} color="#626875" />
                    </button>
                    <button
                        className="editor-icon-button" title="Redo" onClick={redoFn} disabled={!canRedo}
                        style={{ opacity: !canRedo ? 0.4 : 1, cursor: !canRedo ? "not-allowed" : "pointer", border: "none", background: "transparent" }}
                    >
                        <Redo2 size={19} color="#626875" />
                    </button>
                    <span style={{ marginLeft: "8px", color: "#858b96", fontSize: "12px" }}>All changes saved</span>
                </div>
            </div>

            {/* Editor Area */}
            <div style={{ flex: 1, position: "relative", display: "flex", flexDirection: "column" }}>
                <WhiteboardEditor
                    onHistoryChange={(u: boolean, r: boolean, undo: () => void, redo: () => void) => {
                        setCanUndo(u); setCanRedo(r);
                        setUndoFn(() => undo); setRedoFn(() => redo);
                    }}
                />
            </div>
        </div>
    );
}

export default BoardPage;