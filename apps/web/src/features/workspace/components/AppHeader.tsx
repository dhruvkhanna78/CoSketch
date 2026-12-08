import { ArrowLeft, Users, Share } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { ShareModal } from "./ShareModal"; // Make sure path is correct

interface AppHeaderProps {
    onDownloadPng?: () => void;
    title: string;
    onTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    idLabel: string;
    idValue?: string;
    isSaving: boolean;
    type?: "Document" | "Whiteboard";
    titleInputRef?: React.RefObject<HTMLInputElement | null>; // <-- YEH ADD KAR
}

export function AppHeader({
    onDownloadPng,
    title,
    onTitleChange,
    idLabel,
    idValue,
    isSaving,
    type = "Document",
    titleInputRef
}: AppHeaderProps) {
    const navigate = useNavigate();
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);

    return (
        <>
            <header style={{
                height: "64px",
                flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "0 24px", background: "#ffffff", borderBottom: "1px solid #f1f3f5", zIndex: 20
            }}>
                {/* Left Side */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <button
                        onClick={() => navigate("/")}
                        style={{
                            display: "flex", alignItems: "center", justifyContent: "center",
                            border: "none", background: "transparent", cursor: "pointer", color: "#5c6270"
                        }}
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                        <input
                            type="text"
                            value={title}
                            ref={titleInputRef}
                            onChange={onTitleChange}
                            placeholder="Untitled"
                            style={{
                                fontSize: "15px", fontWeight: 500, color: "#202124",
                                border: "none", outline: "none", background: "transparent",
                                padding: 0, margin: 0, width: "300px", display: "block"
                            }}
                        />
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                            <span style={{ color: "#9297a1", fontSize: "12px" }}>
                                {idLabel}: {idValue?.substring(0, 7)}...
                            </span>
                            <span style={{ color: "#9297a1", fontSize: "12px" }}>•</span>
                            <span style={{ color: "#858b96", fontSize: "12px" }}>
                                {isSaving ? "Saving..." : "All changes saved"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Right Side */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    {/* Users */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#626875", fontSize: "13px", fontWeight: 500 }}>
                        <Users size={16} /> 1
                    </div>

                    {/* Share Button */}
                    <button
                        onClick={() => setIsShareModalOpen(true)}
                        style={{
                            display: "flex", alignItems: "center", gap: "6px",
                            background: "#5468ff", color: "#fff", border: "none",
                            padding: "8px 16px", borderRadius: "8px", fontSize: "13px",
                            fontWeight: 500, cursor: "pointer", transition: "background 0.2s"
                        }}
                    >
                        <Share size={14} /> Share
                    </button>
                </div>
            </header>

            {/* Modal */}
            <ShareModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                type={type}
                onDownloadPng={onDownloadPng}
            />
        </>
    );
}