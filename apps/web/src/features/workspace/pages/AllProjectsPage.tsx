import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, Check, Star } from "lucide-react";
import { Header } from "../components/Header";
import "./AllProjectsPage.css";

type Project = {
    id: string;
    title: string;
    type: "Whiteboard" | "Document";
    date: string;
    updatedAt?: string;
    style?: string;
    preview?: string;
    isStarred?: boolean;
};

function AllProjectsPage() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const saved = localStorage.getItem("cosketch-projects");
        if (saved) setProjects(JSON.parse(saved));
    }, []);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setActiveMenuId(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const saveProjectsToStorage = (updatedProjects: Project[]) => {
        setProjects(updatedProjects);
        localStorage.setItem("cosketch-projects", JSON.stringify(updatedProjects));
    };

    const startEditing = (e: React.MouseEvent, project: Project) => {
        e.stopPropagation();
        setEditingId(project.id);
        setEditTitle(project.title);
    };

    const saveTitle = (projectId: string) => {
        if (!editTitle.trim()) {
            setEditingId(null);
            return;
        }
        const updatedProjects = projects.map((p) =>
            p.id === projectId ? { ...p, title: editTitle.trim() } : p
        );
        saveProjectsToStorage(updatedProjects);
        setEditingId(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent, projectId: string) => {
        if (e.key === "Enter") saveTitle(projectId);
        if (e.key === "Escape") setEditingId(null);
    };

    // ✅ Star Toggle Function
    const toggleStar = (e: React.MouseEvent, projectId: string) => {
        e.stopPropagation();
        const updatedProjects = projects.map((p) =>
            p.id === projectId ? { ...p, isStarred: !p.isStarred } : p
        );
        saveProjectsToStorage(updatedProjects);
        setActiveMenuId(null); // Close menu
    };

    const deleteProject = (projectId: string) => {
        const updatedProjects = projects.filter((p) => p.id !== projectId);
        saveProjectsToStorage(updatedProjects);
        setActiveMenuId(null);
        setSelectedIds(selectedIds.filter(id => id !== projectId));
    };

    const toggleSelect = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(i => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleBulkDelete = () => {
        if (window.confirm(`Delete ${selectedIds.length} project(s)?`)) {
            const updatedProjects = projects.filter(p => !selectedIds.includes(p.id));
            saveProjectsToStorage(updatedProjects);
            setSelectedIds([]);
        }
    };

    // ✅ FIX: Invalid Date
    const formatDate = (dateString?: string) => {
        if (!dateString || dateString === "Just now") {
            return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        }
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        }
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    };

    // ✅ Search & Filter Logic
    const filteredProjects = projects.filter(p =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const starredProjects = filteredProjects.filter(p => p.isStarred);
    const normalProjects = filteredProjects.filter(p => !p.isStarred);

    // ✅ Reusable Card Renderer
    const renderProjectCard = (project: Project) => {
        const isSelected = selectedIds.includes(project.id);

        return (
            <div
                key={project.id}
                className={`all-project-card ${activeMenuId === project.id ? "active-menu" : ""} ${isSelected ? "selected" : ""}`}
                style={{
                    position: "relative",
                    border: isSelected ? "2px solid #5468ff" : "1px solid transparent",
                    transition: "all 0.2s ease"
                }}
                onClick={(e) => {
                    if (selectedIds.length > 0) {
                        toggleSelect(e, project.id);
                    } else {
                        navigate(project.type === "Whiteboard" ? `/board/${project.id}` : `/document/${project.id}`);
                    }
                }}
            >
                {/* Hover pe dikhne wala Checkbox */}
                <div
                    className="select-checkbox-wrapper"
                    onClick={(e) => toggleSelect(e, project.id)}
                    style={{
                        position: "absolute", top: "12px", left: "12px", zIndex: 10,
                        opacity: isSelected ? 1 : undefined,
                    }}
                >
                    <div style={{
                        width: "22px", height: "22px", borderRadius: "50%",
                        border: isSelected ? "2px solid #5468ff" : "2px solid #d1d5db",
                        background: isSelected ? "#5468ff" : "#ffffff",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: "pointer", transition: "all 0.2s"
                    }}>
                        {isSelected && <Check size={14} color="#fff" strokeWidth={3} />}
                    </div>
                </div>

                <div
                    className={`all-project-icon ${project.style || "blue"}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (selectedIds.length === 0) {
                            navigate(project.type === "Whiteboard" ? `/board/${project.id}` : `/document/${project.id}`);
                        } else {
                            toggleSelect(e, project.id);
                        }
                    }}
                >
                    <span>{project.preview || "✳"}</span>
                </div>

                <div className="all-project-info">
                    {editingId === project.id ? (
                        <input
                            autoFocus
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => saveTitle(project.id)}
                            onKeyDown={(e) => handleKeyDown(e, project.id)}
                            className="edit-input"
                            onClick={(e) => e.stopPropagation()}
                        />
                    ) : (
                        <h3
                            onDoubleClick={(e) => startEditing(e, project)}
                            title="Double click to rename"
                        >
                            {project.title}
                        </h3>
                    )}
                    <p>{project.type} · {formatDate(project.updatedAt || project.date)}</p>
                </div>

                {/* Star Icon (Agar starred hai toh card pe dikhega) */}
                {/* Star Icon (Agar starred hai toh card pe dikhega) */}
                {project.isStarred && (
                    <div style={{ position: "absolute", top: "14px", right: "56px", color: "#fbbf24" }}>
                        <Star size={16} fill="#fbbf24" color="#fbbf24" />
                    </div>
                )}

                <div
                    className="menu-wrapper"
                    ref={activeMenuId === project.id ? menuRef : null}
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        className="more-button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === project.id ? null : project.id);
                        }}
                    >
                        ···
                    </button>

                    {activeMenuId === project.id && (
                        <div className="dropdown-menu">
                            <button className="dropdown-item" onClick={(e) => { e.stopPropagation(); setActiveMenuId(null); startEditing(e, project); }}>
                                Rename
                            </button>
                            {/* ✅ Delete hata kar Star add kiya */}
                            <button className="dropdown-item" onClick={(e) => toggleStar(e, project.id)} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <Star size={14} fill={project.isStarred ? "#fbbf24" : "none"} color={project.isStarred ? "#fbbf24" : "currentColor"} />
                                {project.isStarred ? "Unstar" : "Star"}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="all-projects-page" style={{ position: "relative", minHeight: "100vh", paddingBottom: selectedIds.length > 0 ? "100px" : "0" }}>
            <Header
                showBackButton
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
            />

            <main className="all-projects-content">
                <div className="all-projects-header">
                    <h1>All Projects</h1>
                    <p>Your workspace projects.</p>
                </div>
                {filteredProjects.length === 0 ? (
                    <div className="empty-state">
                        <p>{projects.length === 0 ? "No projects yet. Create your first project!" : "No projects found matching your search."}</p>
                        {projects.length === 0 && (
                            <button className="create-btn" onClick={() => navigate("/")}>
                                Go to Dashboard
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {/* ✅ STARRED SECTION */}
                        {starredProjects.length > 0 && (
                            <div style={{ marginBottom: "40px" }}>
                                <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#374151", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                                    <Star size={16} fill="#fbbf24" color="#fbbf24" /> Starred
                                </h2>
                                <div className="all-projects-grid">
                                    {starredProjects.map(renderProjectCard)}
                                </div>
                            </div>
                        )}

                        {/* ✅ ALL PROJECTS SECTION */}
                        <div>
                            <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#374151", marginBottom: "16px" }}>
                                {starredProjects.length > 0 ? "All Projects" : "Projects"}
                            </h2>
                            <div className="all-projects-grid">
                                {normalProjects.map(renderProjectCard)}
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* FLOATING ACTION BAR */}
            {selectedIds.length > 0 && (
                <div style={{
                    position: "fixed",
                    bottom: "32px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#ffffff",
                    color: "#374151",
                    padding: "12px 24px",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "24px",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)",
                    zIndex: 100,
                    animation: "slideUp 0.3s ease-out"
                }}>
                    <span style={{ fontSize: "14px", fontWeight: 600 }}>
                        {selectedIds.length} selected
                    </span>

                    <div style={{ width: "1px", height: "20px", background: "#e5e7eb" }} />

                    <button
                        onClick={handleBulkDelete}
                        style={{
                            display: "flex", alignItems: "center", gap: "8px",
                            background: "transparent", color: "#ef4444", border: "none",
                            cursor: "pointer", fontSize: "14px", fontWeight: 500
                        }}
                    >
                        <Trash2 size={18} /> Delete
                    </button>

                    <button
                        onClick={() => setSelectedIds([])}
                        style={{
                            background: "#f3f4f6", color: "#4b5563", border: "none",
                            padding: "6px 12px", borderRadius: "6px", cursor: "pointer",
                            fontSize: "13px", fontWeight: 500
                        }}
                    >
                        Cancel
                    </button>
                </div>
            )}

            {/* CSS Animation for Bottom Bar */}
            <style>
                {`
                    @keyframes slideUp {
                        from { opacity: 0; transform: translate(-50%, 20px); }
                        to { opacity: 1; transform: translate(-50%, 0); }
                    }
                    .all-project-card .select-checkbox-wrapper {
                        opacity: 0;
                        transition: opacity 0.2s ease;
                    }
                    .all-project-card:hover .select-checkbox-wrapper,
                    .all-project-card.selected .select-checkbox-wrapper {
                        opacity: 1 !important;
                    }
                `}
            </style>
        </div>
    );
}

export default AllProjectsPage;