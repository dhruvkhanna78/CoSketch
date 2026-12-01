import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Undo2, Redo2 } from "lucide-react";

import WhiteboardEditor from "../components/whiteboard/WhiteboardEditor";
import { useWhiteboard } from "../components/whiteboard/useWhiteboard";
import { ViewState, CanvasShape } from "../components/whiteboard/types";

function BoardPage() {
    const { boardId } = useParams();
    const navigate = useNavigate();

    // Whiteboard State
    const whiteboardState = useWhiteboard();
    const [view, setView] = useState<ViewState>({ scale: 1, x: 0, y: 0 });
    const [shapes, setShapes] = useState<CanvasShape[]>([]);

    // Handle physical mouse back/forward buttons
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

    // Dummy handlers for now (we can implement history next!)
    const handleUndo = () => console.log("Undo clicked");
    const handleRedo = () => console.log("Redo clicked");

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>

            {/* Unified Top Bar */}
            <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 24px",
                background: "#fff",
                borderBottom: "1px solid #e8e9ed"
            }}>

                {/* Left Side: Back Button, Title & Board ID */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <button
                        onClick={() => navigate("/")}
                        style={{ border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", color: "#626875" }}
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div style={{ width: "1px", height: "24px", background: "#e8e9ed" }} />

                    <div>
                        <strong style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#202124" }}>Untitled board</strong>
                        <span style={{ display: "block", marginTop: "3px", color: "#9297a1", fontSize: "11px" }}>Board ID: {boardId}</span>
                    </div>
                </div>

                {/* Right Side: Undo/Redo & Status */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <button
                        className="editor-icon-button"
                        title="Undo"
                        onClick={handleUndo}
                    >
                        <Undo2 size={19} />
                    </button>
                    <button
                        className="editor-icon-button"
                        title="Redo"
                        onClick={handleRedo}
                    >
                        <Redo2 size={19} />
                    </button>

                    <span style={{ marginLeft: "8px", color: "#858b96", fontSize: "12px" }}>All changes saved</span>
                </div>
            </div>

            {/* Editor Area (No Tabs, just the Whiteboard) */}
            <div style={{ flex: 1, position: "relative" }}>
                <WhiteboardEditor
                    view={view}
                    setView={setView}
                    shapes={shapes}
                    setShapes={setShapes}
                    state={whiteboardState}
                />
            </div>
        </div>
    );
}

export default BoardPage;