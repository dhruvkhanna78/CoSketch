import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Undo2, Redo2 } from "lucide-react";
import { WhiteboardEditor } from "../components/whiteboard/WhiteboardEditor";
import { AppHeader } from "../components/AppHeader"; // Sahi path

function BoardPage() {
    const { boardId } = useParams();
    const navigate = useNavigate();

    const [boardTitle, setBoardTitle] = useState("Untitled board");
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [undoFn, setUndoFn] = useState<() => void>(() => { });
    const [redoFn, setRedoFn] = useState<() => void>(() => { });
    const [isSaving, setIsSaving] = useState(false);

    // Load Title
    useEffect(() => {
        const savedProjects = JSON.parse(localStorage.getItem("cosketch-projects") || "[]");
        const project = savedProjects.find((p: any) => p.id === boardId);
        if (project) setBoardTitle(project.title);
    }, [boardId]);

    // Save Title
    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTitle = e.target.value;
        setBoardTitle(newTitle);

        setIsSaving(true);
        const savedProjects = JSON.parse(localStorage.getItem("cosketch-projects") || "[]");
        const updated = savedProjects.map((p: any) =>
            p.id === boardId ? { ...p, title: newTitle || "Untitled board" } : p
        );
        localStorage.setItem("cosketch-projects", JSON.stringify(updated));

        setTimeout(() => setIsSaving(false), 800);
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
            {/* NAYA HEADER */}
            <AppHeader
                title={boardTitle}
                onTitleChange={handleTitleChange}
                idLabel="Board ID"
                idValue={boardId}
                isSaving={isSaving}
            />

            {/* Canvas Area */}
            <div style={{ flex: 1, position: "relative", display: "flex", flexDirection: "column" }}>

                {/* Floating Undo/Redo */}
                <div style={{ position: "absolute", top: "24px", right: "24px", display: "flex", alignItems: "center", gap: "4px", background: "#ffffff", padding: "6px", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", zIndex: 50 }}>
                    <button onClick={undoFn} disabled={!canUndo} style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", cursor: canUndo ? "pointer" : "not-allowed", opacity: canUndo ? 1 : 0.4 }}>
                        <Undo2 size={18} />
                    </button>
                    <button onClick={redoFn} disabled={!canRedo} style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", cursor: canRedo ? "pointer" : "not-allowed", opacity: canRedo ? 1 : 0.4 }}>
                        <Redo2 size={18} />
                    </button>
                </div>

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