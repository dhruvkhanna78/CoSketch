import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./DocEditor.css";

interface DocEditorProps {
    boardId: string;
}

export default function DocEditor({ boardId }: DocEditorProps) {
    const navigate = useNavigate();
    const [content, setContent] = useState<string>("");

    // Fake "loading" state (in the future, fetch from your backend here)
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Simulate fetching document data
        const fetchDoc = async () => {
            setIsLoading(true);
            // const res = await api.get(`/boards/${boardId}/doc`);
            // setContent(res.data.content);

            // Dummy delay
            setTimeout(() => {
                setContent("Welcome to the Document Editor!\n\nStart typing here...");
                setIsLoading(false);
            }, 300);
        };

        fetchDoc();
    }, [boardId]);

    return (
        <div className="doc-editor-layout">
            <header className="editor-header">
                <div className="editor-header-left">
                    <button
                        className="editor-icon-button"
                        title="Back to dashboard"
                        onClick={() => navigate("/")}
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div>
                        <strong>Untitled Document</strong>
                        <span className="editor-board-status">
                            Board ID: {boardId}
                        </span>
                    </div>
                </div>

                <div className="editor-header-right">
                    <span className="editor-save-status">
                        {isLoading ? "Loading..." : "All changes saved"}
                    </span>
                </div>
            </header>

            <main className="doc-editor-main">
                {isLoading ? (
                    <div className="doc-editor-loading">Loading document...</div>
                ) : (
                    <div className="doc-editor-page">
                        <textarea
                            className="doc-editor-textarea"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Start writing..."
                            spellCheck={false}
                        />
                    </div>
                )}
            </main>
        </div>
    );
}