import { X, Link as LinkIcon, Globe, Download, FileType2, FileImage, FileCode2, ChevronDown } from "lucide-react";
import { useState } from "react";

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    type?: "Document" | "Whiteboard";
    onDownloadPng?: () => void; // Doc Editor se PNG download karne ke liye
}

export function ShareModal({ isOpen, onClose, type = "Document", onDownloadPng }: ShareModalProps) {
    const [isCopied, setIsCopied] = useState(false);
    const [showDownloadMenu, setShowDownloadMenu] = useState(false);

    const [accessLevel, setAccessLevel] = useState("Can view");
    const [showAccessMenu, setShowAccessMenu] = useState(false);

    if (!isOpen) return null;

    const handleCopyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const downloadPdf = () => {
        setShowDownloadMenu(false);
        window.print();
    };

    const downloadWhiteboard = (format: "png" | "pdf" | "svg") => {
        setShowDownloadMenu(false);
        // Whiteboard ke liye custom event fire karenge
        window.dispatchEvent(new CustomEvent("download-whiteboard", { detail: format }));
    };

    return (
        <div style={{
            position: "fixed", inset: 0, zIndex: 1000,
            display: "flex", alignItems: "center", justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)"
        }} onClick={onClose}>

            <div style={{
                width: "420px", background: "#fff", borderRadius: "16px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.15)", padding: "24px",
                display: "flex", flexDirection: "column", gap: "20px",
                animation: "modalFadeIn 0.2s ease-out", position: "relative"
            }} onClick={(e) => e.stopPropagation()}>

                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "#111827" }}>
                        Share {type.toLowerCase()}
                    </h2>
                    <button onClick={onClose} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6b7280" }}>
                        <X size={20} />
                    </button>
                </div>

                {/* Access Level */}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "#374151" }}>General Access</span>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "10px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#374151" }}>
                            <div style={{ background: "#f3f4f6", padding: "8px", borderRadius: "50%" }}>
                                <Globe size={18} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                                <span style={{ fontSize: "13px", fontWeight: 500 }}>Anyone with the link</span>
                                <span style={{ fontSize: "11px", color: "#6b7280" }}>Must have link to access</span>
                            </div>
                        </div>

                        {/* CUSTOM DROPDOWN */}
                        <div style={{ position: "relative" }}>
                            <button
                                type="button"
                                onClick={() => setShowAccessMenu(!showAccessMenu)}
                                style={{
                                    display: "flex", alignItems: "center", gap: "6px",
                                    background: "#f9fafb", border: "1px solid #e5e7eb",
                                    padding: "6px 10px", borderRadius: "6px",
                                    fontSize: "13px", fontWeight: 500, color: "#374151",
                                    cursor: "pointer"
                                }}
                            >
                                {accessLevel}
                                <ChevronDown size={14} style={{ opacity: 0.5 }} />
                            </button>

                            {showAccessMenu && (
                                <>
                                    <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setShowAccessMenu(false)} />
                                    <div style={{
                                        position: "absolute", top: "calc(100% + 4px)", right: 0,
                                        background: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px",
                                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 100, width: "120px",
                                        padding: "4px", display: "flex", flexDirection: "column", gap: "2px"
                                    }}>
                                        {["Can view", "Can edit"].map((level) => (
                                            <button
                                                key={level}
                                                type="button"
                                                onClick={() => {
                                                    setAccessLevel(level);
                                                    setShowAccessMenu(false);
                                                }}
                                                style={{
                                                    padding: "8px 10px", borderRadius: "4px", border: "none",
                                                    background: accessLevel === level ? "#f1f3f5" : "transparent",
                                                    color: "#374151", fontSize: "13px", cursor: "pointer", textAlign: "left"
                                                }}
                                                onMouseEnter={(e) => { if (accessLevel !== level) e.currentTarget.style.background = "#f9fafb"; }}
                                                onMouseLeave={(e) => { if (accessLevel !== level) e.currentTarget.style.background = "transparent"; }}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Copy Link Button */}
                <button
                    onClick={handleCopyLink}
                    style={{
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                        background: "#5468ff", color: "#ffffff", border: "none",
                        padding: "12px", borderRadius: "8px", fontSize: "14px", fontWeight: 600,
                        cursor: "pointer", transition: "background 0.2s", width: "100%"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#4154d6"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "#5468ff"}
                >
                    <LinkIcon size={18} /> {isCopied ? "Link Copied!" : "Copy link"}
                </button>

                <div style={{ height: "1px", background: "#e5e7eb", margin: "4px 0" }} />

                {/* Action Grid (Only Working Features) */}
                <div style={{ display: "flex", gap: "24px", justifyContent: "center" }}>

                    {/* DOWNLOAD */}
                    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                        <div
                            onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                            style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", color: "#4b5563", cursor: "pointer", border: "1px solid #e5e7eb" }}
                        >
                            <Download size={20} />
                        </div>
                        <span style={{ fontSize: "12px", color: "#4b5563", textAlign: "center" }}>Download</span>

                        {showDownloadMenu && (
                            <>
                                <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setShowDownloadMenu(false)} />
                                <div style={{
                                    position: "absolute",
                                    top: "100%",
                                    left: "0", // Left align kiya taaki screen se bahar na jaye
                                    background: "#fff",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "8px",
                                    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                                    zIndex: 100,
                                    width: "160px",
                                    display: "flex",
                                    flexDirection: "column",
                                    padding: "4px",
                                    marginTop: "8px"
                                }}>
                                    {type === "Document" ? (
                                        <>
                                            <button onClick={downloadPdf} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "none", background: "transparent", cursor: "pointer", fontSize: "13px", color: "#374151", borderRadius: "4px" }} onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                                                <FileType2 size={16} /> Save as PDF
                                            </button>
                                            <button onClick={() => { onDownloadPng?.(); setShowDownloadMenu(false); }} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "none", background: "transparent", cursor: "pointer", fontSize: "13px", color: "#374151", borderRadius: "4px" }} onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                                                <FileImage size={16} /> Save as PNG
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => downloadWhiteboard("pdf")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "none", background: "transparent", cursor: "pointer", fontSize: "13px", color: "#374151", borderRadius: "4px" }} onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                                                <FileType2 size={16} /> Save as PDF
                                            </button>
                                            <button onClick={() => downloadWhiteboard("png")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "none", background: "transparent", cursor: "pointer", fontSize: "13px", color: "#374151", borderRadius: "4px" }} onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                                                <FileImage size={16} /> Save as PNG
                                            </button>
                                            <button onClick={() => downloadWhiteboard("svg")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "none", background: "transparent", cursor: "pointer", fontSize: "13px", color: "#374151", borderRadius: "4px" }} onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                                                <FileCode2 size={16} /> Save as SVG
                                            </button>
                                        </>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* DUMMY BUTTONS WITH TOOLTIP */}
                    {[
                        { icon: LinkIcon, label: "Public link" },
                        { icon: Globe, label: "Embed" },
                    ].map((item, i) => (
                        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", position: "relative" }} className="coming-soon-btn">
                            <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#f9fafb", border: "1px dashed #d1d5db", display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", cursor: "not-allowed" }}>
                                <item.icon size={20} />
                            </div>
                            <span style={{ fontSize: "12px", color: "#9ca3af", textAlign: "center" }}>{item.label}</span>

                            {/* Tooltip on Hover */}
                            <div className="coming-soon-tooltip" style={{ position: "absolute", top: "-30px", background: "#111827", color: "#fff", fontSize: "11px", padding: "4px 8px", borderRadius: "4px", opacity: 0, pointerEvents: "none", whiteSpace: "nowrap", transition: "opacity 0.2s" }}>
                                Coming soon
                            </div>
                        </div>
                    ))}

                </div>

            </div>
            <style>
                {`
                    @keyframes modalFadeIn {
                        from { opacity: 0; transform: scale(0.95); }
                        to { opacity: 1; transform: scale(1); }
                    }
                    .coming-soon-btn:hover .coming-soon-tooltip {
                        opacity: 1 !important;
                    }
                `}
            </style>
        </div>
    );
}