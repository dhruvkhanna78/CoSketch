import "./DashboardPage.css";
import { useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";

type Project = {
    id: string;
    title: string;
    type: "Whiteboard" | "Document";
    date: string;
    style?: string;
    preview?: string;
};

const STORAGE_KEY = "cosketch-projects";

function getSavedProjects(): Project[] {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return [];
        return JSON.parse(saved);
    } catch {
        return [];
    }
}

function DashboardPage() {
    const navigate = useNavigate();
    const [savedProjects, setSavedProjects] = useState<Project[]>(getSavedProjects);

    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");

    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setActiveMenuId(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const createProject = (type: "Whiteboard" | "Document") => {
        const id = crypto.randomUUID();
        const newProject: Project = {
            id,
            title: type === "Whiteboard" ? "Untitled Whiteboard" : "Untitled Document",
            type,
            date: "Just now",
            style: type === "Whiteboard" ? "blue" : "orange",
            preview: type === "Whiteboard" ? "✳" : "Aa",
        };
        const updatedProjects = [newProject, ...savedProjects];
        setSavedProjects(updatedProjects);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProjects));

        // Agar Document hai, toh recent_docs mein bhi save karo
        if (type === "Document") {
            const recentDocs = JSON.parse(localStorage.getItem("recent_docs") || "[]");
            recentDocs.unshift({
                id,
                title: newProject.title,
                type: "document",
                updatedAt: new Date().toISOString()
            });
            localStorage.setItem("recent_docs", JSON.stringify(recentDocs));
        }

        navigate(type === "Whiteboard" ? `/board/${id}` : `/document/${id}`);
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
        const updatedProjects = savedProjects.map((p) =>
            p.id === projectId ? { ...p, title: editTitle.trim() } : p
        );
        setSavedProjects(updatedProjects);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProjects));

        // Recent docs mein bhi title update karo
        const project = savedProjects.find(p => p.id === projectId);
        if (project && project.type === "Document") {
            const recentDocs = JSON.parse(localStorage.getItem("recent_docs") || "[]");
            const updatedDocs = recentDocs.map((d: any) =>
                d.id === projectId ? { ...d, title: editTitle.trim(), updatedAt: new Date().toISOString() } : d
            );
            localStorage.setItem("recent_docs", JSON.stringify(updatedDocs));
        }

        setEditingId(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent, projectId: string) => {
        if (e.key === "Enter") saveTitle(projectId);
        if (e.key === "Escape") setEditingId(null);
    };

    const deleteProject = (projectId: string) => {
        const project = savedProjects.find(p => p.id === projectId);
        if (project && project.type === "Document") {
            const recentDocs = JSON.parse(localStorage.getItem("recent_docs") || "[]");
            const updatedDocs = recentDocs.filter((d: any) => d.id !== projectId);
            localStorage.setItem("recent_docs", JSON.stringify(updatedDocs));
        }

        const updatedProjects = savedProjects.filter((p) => p.id !== projectId);
        setSavedProjects(updatedProjects);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProjects));
        setActiveMenuId(null);
    };

    return (
        <div className="dashboard">
            <nav className="topbar">
                <div className="brand">
                    <span className="brand-icon">✳</span>
                    CoSketch
                </div>
                <div className="nav-right">
                    <div className="search-box">
                        <span>⌕</span>
                        <input placeholder="Search your workspace..." />
                        <span className="shortcut">⌘ K</span>
                    </div>
                    <button className="icon-button">♧</button>
                    <div className="avatar">D</div>
                </div>
            </nav>

            <main className="dashboard-content">
                <section className="hero">
                    <div className="hero-copy">
                        <span className="eyebrow">YOUR CREATIVE WORKSPACE</span>
                        <h1>Turn ideas into<br />something <span>great.</span></h1>
                        <p>A space to think, create and collaborate.<br />Bring your ideas to life, together.</p>
                    </div>
                    <div className="hero-art">
                        <div className="art-card art-card-one"><span>✳</span><div className="art-line" /><div className="art-line short" /></div>
                        <div className="art-card art-card-two"><span>✎</span><div className="art-line" /><div className="art-line short" /></div>
                        <div className="art-orbit">✦</div>
                    </div>
                </section>

                <section className="create-section">
                    <div className="section-heading">
                        <div>
                            <h2>What would you like to create?</h2>
                            <p>Start with a blank canvas or a fresh document.</p>
                        </div>
                    </div>
                    <div className="create-grid">
                        <button className="create-card board-card" onClick={() => createProject("Whiteboard")}>
                            <div className="create-icon">✳</div>
                            <div className="create-text">
                                <h3>New Whiteboard</h3>
                                <p>Sketch, brainstorm and collaborate on an infinite canvas.</p>
                                <span>Start creating ↗</span>
                            </div>
                        </button>
                        <button className="create-card document-card" onClick={() => createProject("Document")}>
                            <div className="create-icon">▤</div>
                            <div className="create-text">
                                <h3>New Document</h3>
                                <p>Write, organize and edit together in real time.</p>
                                <span>Start writing ↗</span>
                            </div>
                        </button>
                    </div>
                </section>

                <section className="recent-section">
                    <div className="recent-heading">
                        <div>
                            <h2>Recent work</h2>
                            <p>Pick up where you left off.</p>
                        </div>
                        <button className="view-all" onClick={() => navigate("/projects")}>View all projects →</button>
                    </div>

                    <div className="projects-grid">
                        {savedProjects.map((project) => (
                            <div
                                className={`project-card ${activeMenuId === project.id ? "active-menu" : ""}`}
                                key={project.id}
                            >
                                {/* Sirf preview pe click karne se navigate hoga */}
                                <div
                                    className={`project-preview ${project.style || "blue"}`}
                                    onClick={() => navigate(project.type === "Whiteboard" ? `/board/${project.id}` : `/document/${project.id}`)}
                                >
                                    <span>{project.preview || "✳"}</span>
                                    <div className="preview-decoration" />
                                </div>

                                <div className="project-info">
                                    <div className="project-title-area">
                                        {editingId === project.id ? (
                                            <input
                                                autoFocus
                                                value={editTitle}
                                                onChange={(e) => setEditTitle(e.target.value)}
                                                onBlur={() => saveTitle(project.id)}
                                                onKeyDown={(e) => handleKeyDown(e, project.id)}
                                                className="edit-input"
                                            />
                                        ) : (
                                            <h3
                                                onDoubleClick={(e) => startEditing(e, project)}
                                                title="Double click to rename"
                                            >
                                                {project.title}
                                            </h3>
                                        )}
                                        <p>{project.type} · {project.date}</p>
                                    </div>

                                    {/* Dropdown Wrapper */}
                                    <div
                                        className="menu-wrapper"
                                        ref={activeMenuId === project.id ? menuRef : null}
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
                                                <button
                                                    className="dropdown-item"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveMenuId(null);
                                                        startEditing(e, project);
                                                    }}
                                                >
                                                    Rename
                                                </button>
                                                <button
                                                    className="dropdown-item delete"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteProject(project.id);
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}

                        {savedProjects.length === 0 && (
                            <p style={{ color: "gray", padding: "20px" }}>No recent projects found. Create one to get started!</p>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default DashboardPage;