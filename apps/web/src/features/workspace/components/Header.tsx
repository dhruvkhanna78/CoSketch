import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";

interface HeaderProps {
    showBackButton?: boolean;
    searchQuery?: string;
    onSearchChange?: (query: string) => void;
}

export function Header({ showBackButton, searchQuery, onSearchChange }: HeaderProps) {
    const navigate = useNavigate();

    return (
        <nav style={{
            position: "sticky", // ✅ Header Sticky ho gaya
            top: 0,
            zIndex: 50,
            height: "64px", // Thoda compact kiya
            padding: "0 24px",
            background: "rgba(255, 255, 255, 0.95)", // Glassmorphism
            backdropFilter: "blur(10px)",
            borderBottom: "1px solid #eceef3",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
        }}>
            {/* Left Side */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                {showBackButton ? (
                    <button
                        onClick={() => navigate("/")}
                        style={{
                            display: "flex", alignItems: "center", gap: "6px",
                            background: "transparent", border: "none", cursor: "pointer",
                            color: "#6b7280", fontSize: "14px", fontWeight: 600,
                            padding: "6px 10px", borderRadius: "6px", transition: "background 0.2s"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                        <ArrowLeft size={18} /> Dashboard
                    </button>
                ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: 700, color: "#111827" }}>
                        <div style={{ background: "#5468ff", color: "#fff", width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            ✳
                        </div>
                        CoSketch
                    </div>
                )}
            </div>

            {/* Right Side: Search & Profile */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>

                {/* CLEAN SEARCH BAR */}
                <div style={{
                    display: "flex", alignItems: "center", gap: "8px",
                    background: "#f3f4f6", padding: "8px 12px", borderRadius: "8px",
                    width: "260px", border: "1px solid transparent", transition: "border 0.2s"
                }}
                    onFocus={(e) => e.currentTarget.style.border = "1px solid #5468ff"}
                    onBlur={(e) => e.currentTarget.style.border = "1px solid transparent"}
                >
                    <Search size={16} color="#9ca3af" />
                    <input
                        type="text"
                        placeholder="Search..."
                        value={searchQuery || ""}
                        onChange={(e) => onSearchChange?.(e.target.value)}
                        style={{
                            border: "none", background: "transparent", outline: "none",
                            fontSize: "13px", width: "100%", color: "#111827", fontWeight: 500
                        }}
                    />
                    {/* ⌘ K wala box hata diya taaki clean lage */}
                </div>

                {/* PROFILE PIC CORNER MEIN */}
                <div style={{
                    width: "32px", height: "32px", borderRadius: "50%",
                    background: "#5468ff", color: "#fff",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "13px", fontWeight: 600, cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(84, 104, 255, 0.3)"
                }}>
                    D
                </div>
            </div>
        </nav>
    );
}