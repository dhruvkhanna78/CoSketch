import { useState } from "react";
import { useParams } from "react-router-dom";
import { FileText, Presentation } from "lucide-react";
import WhiteboardEditor from "../components/whiteboard/WhiteboardEditor";
import DocEditor from "../components/doc-editor/DocEditor";

function BoardPage() {
    const { boardId } = useParams();
    const [mode, setMode] = useState<"board" | "doc">("board");

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>

            {/* Editor View */}
            <div style={{ flex: 1, position: "relative" }}>
                {mode === "board" ? (
                    <WhiteboardEditor boardId={boardId ?? ""} />
                ) : (
                    <DocEditor boardId={boardId ?? ""} />
                )}
            </div>
        </div>
    );
}

export default BoardPage;