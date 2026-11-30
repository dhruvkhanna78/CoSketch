import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./AllProjectsPage.css";

type Project = {
    id: string;
    title: string;
    type: "Whiteboard" | "Document";
    date: string;
    style?: string;
    preview?: string;
};

function AllProjectsPage() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState<Project[]>([]);

    // States for Menu and Editing
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const saved = localStorage.getItem("cosketch-projects");
        if (saved) setProjects(JSON.parse(saved));
    }, []);

    // Close menu on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setActiveMenuId(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Helper to save projects to state + localStorage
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

    const deleteProject = (projectId: string) => {
        const updatedProjects = projects.filter((p) => p.id !== projectId);
        saveProjectsToStorage(updatedProjects);
        setActiveMenuId(null);
    };

    return (
        <div className="all-projects-page">
            <nav className="all-projects-topbar">
                <button className="back-btn" onClick={() => navigate("/")}>
                    ← Dashboard
                </button>
            </nav>

            <main className="all-projects-content">
                <div className="all-projects-header">
                    <h1>All Projects</h1>
                    <p>Your workspace projects.</p>
                </div>

                {projects.length === 0 ? (
                    <div className="empty-state">
                        <p>No projects yet. Create your first project!</p>
                        <button className="create-btn" onClick={() => navigate("/")}>
                            Go to Dashboard
                        </button>
                    </div>
                ) : (
                    <div className="all-projects-grid">
                        {projects.map((project) => (
                            <div
                                key={project.id}
                                className={`all-project-card ${activeMenuId === project.id ? "active-menu" : ""}`}
                            >
                                <div
                                    className={`all-project-icon ${project.style || "blue"}`}
                                    onClick={() => navigate(
                                        project.type === "Whiteboard"
                                            ? `/board/${project.id}`
                                            : `/document/${project.id}`
                                    )}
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
                                            onClick={() => navigate(
                                                project.type === "Whiteboard"
                                                    ? `/board/${project.id}`
                                                    : `/document/${project.id}`
                                            )}
                                        >
                                            {project.title}
                                        </h3>
                                    )}
                                    <p>{project.type} · {project.date}</p>
                                </div>

                                {/* Dropdown Menu */}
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
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default AllProjectsPage;