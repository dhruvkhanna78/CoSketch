import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Link as LinkIcon, Quote, Highlighter, Type, Heading1, Heading2, Heading3, ChevronDown, Undo2, Redo2, Palette, Pipette, X, Image as ImageIcon } from "lucide-react";
import { useEditor, EditorContent, Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import FontFamily from "@tiptap/extension-font-family";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Extension } from "@tiptap/core";
import { HexColorPicker } from "react-colorful";
import { CustomImage } from "./CustomImage";
import { AppHeader } from "../AppHeader";
import "./DocEditor.css";

// Custom FontSize Extension
const FontSize = Extension.create({
    name: "fontSize",
    addGlobalAttributes() {
        return [
            {
                types: ["textStyle"],
                attributes: {
                    fontSize: {
                        default: null,
                        parseHTML: (element) => element.style.fontSize || null,
                        renderHTML: (attributes) =>
                            attributes.fontSize
                                ? { style: `font-size: ${attributes.fontSize}` }
                                : {},
                    },
                },
            },
        ];
    },
});

// --- TOOLBAR COMPONENT ---
const MenuBar = ({ editor }: { editor: Editor | null }) => {
    const [isHeadingOpen, setIsHeadingOpen] = useState(false);
    const [isFontFamilyOpen, setIsFontFamilyOpen] = useState(false);
    const [isFontSizeOpen, setIsFontSizeOpen] = useState(false);
    const [isColorOpen, setIsColorOpen] = useState(false);
    const [isHighlightOpen, setIsHighlightOpen] = useState(false);

    if (!editor) return null;

    const setLink = () => {
        const previousUrl = editor.getAttributes("link").href;
        const url = window.prompt("URL", previousUrl);
        if (url === null) return;
        if (url === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }
        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    };

    const ToolbarBtn = ({ onClick, isActive, children, title }: any) => (
        <button
            type="button"
            onClick={(e) => { e.preventDefault(); onClick(); }}
            title={title}
            className={`doc-toolbar-btn ${isActive ? "is-active" : ""}`}
        >
            {children}
        </button>
    );

    const Divider = () => <div className="doc-toolbar-divider" />;

    const currentHeading = editor.isActive("heading", { level: 1 }) ? "Heading 1" :
        editor.isActive("heading", { level: 2 }) ? "Heading 2" :
            editor.isActive("heading", { level: 3 }) ? "Heading 3" : "Normal Text";

    const currentFontFamily = editor.getAttributes("textStyle").fontFamily || "Inter";
    const currentColor = editor.getAttributes("textStyle").color || "#111827";
    const currentFontSize = editor.getAttributes("textStyle").fontSize || "16px";

    return (
        <div className="doc-toolbar">
            {/* Undo / Redo */}
            <div className="doc-toolbar-group">
                <ToolbarBtn title="Undo" onClick={() => editor.chain().focus().undo().run()} isActive={false}><Undo2 size={16} /></ToolbarBtn>
                <ToolbarBtn title="Redo" onClick={() => editor.chain().focus().redo().run()} isActive={false}><Redo2 size={16} /></ToolbarBtn>
            </div>

            <Divider />

            {/* Heading Dropdown */}
            <div style={{ position: "relative" }}>
                <button type="button" onClick={(e) => { e.preventDefault(); setIsHeadingOpen(!isHeadingOpen); }} className="toolbar-select-btn" style={{ width: "110px" }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentHeading}</span>
                    <ChevronDown size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
                </button>
                {isHeadingOpen && (
                    <>
                        <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setIsHeadingOpen(false)} />
                        <div className="toolbar-dropdown" style={{ width: "160px" }}>
                            {[
                                { label: "Normal Text", icon: Type, level: "p" },
                                { label: "Heading 1", icon: Heading1, level: "1" },
                                { label: "Heading 2", icon: Heading2, level: "2" },
                                { label: "Heading 3", icon: Heading3, level: "3" },
                            ].map((item) => (
                                <button key={item.level} type="button" onClick={() => {
                                    if (item.level === "p") editor.chain().focus().setParagraph().run();
                                    else editor.chain().focus().toggleHeading({ level: parseInt(item.level) as any }).run();
                                    setIsHeadingOpen(false);
                                }}
                                    className={`toolbar-dropdown-item ${(item.level === "p" && editor.isActive("paragraph")) || editor.isActive("heading", { level: parseInt(item.level) as any }) ? "active" : ""}`}
                                    style={{ whiteSpace: "nowrap" }}
                                >
                                    <item.icon size={16} style={{ flexShrink: 0 }} />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>

            <Divider />

            {/* Font Family Dropdown */}
            <div style={{ position: "relative" }}>
                <button type="button" onClick={(e) => { e.preventDefault(); setIsFontFamilyOpen(!isFontFamilyOpen); }} className="toolbar-select-btn" style={{ width: "140px", justifyContent: "space-between" }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentFontFamily}</span>
                    <ChevronDown size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
                </button>
                {isFontFamilyOpen && (
                    <>
                        <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setIsFontFamilyOpen(false)} />
                        <div className="toolbar-dropdown" style={{ width: "140px" }}>
                            {["Inter", "Arial", "Times New Roman", "Courier New", "Georgia"].map((font) => (
                                <button key={font} type="button" onClick={() => {
                                    editor.chain().focus().setFontFamily(font).run();
                                    setIsFontFamilyOpen(false);
                                }} className={`toolbar-dropdown-item ${currentFontFamily === font ? "active" : ""}`} style={{ fontFamily: font }}>
                                    {font}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Font Size Dropdown */}
            <div style={{ position: "relative" }}>
                <button type="button" onClick={(e) => { e.preventDefault(); setIsFontSizeOpen(!isFontSizeOpen); }} className="toolbar-select-btn" style={{ width: "60px" }}>
                    {currentFontSize.replace("px", "")} <ChevronDown size={14} style={{ opacity: 0.5 }} />
                </button>
                {isFontSizeOpen && (
                    <>
                        <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setIsFontSizeOpen(false)} />
                        <div className="toolbar-dropdown" style={{ width: "80px", maxHeight: "200px", overflowY: "auto" }}>
                            {["12px", "14px", "16px", "18px", "20px", "24px", "30px", "36px", "48px"].map((size) => (
                                <button key={size} type="button" onClick={() => {
                                    editor.chain().focus().setMark('textStyle', { fontSize: size }).run();
                                    setIsFontSizeOpen(false);
                                }} className={`toolbar-dropdown-item ${currentFontSize === size ? "active" : ""}`}>
                                    {size.replace("px", "")}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Formatting Group */}
            <div className="doc-toolbar-group">
                <ToolbarBtn title="Bold" onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive("bold")}><Bold size={16} /></ToolbarBtn>
                <ToolbarBtn title="Italic" onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive("italic")}><Italic size={16} /></ToolbarBtn>
                <ToolbarBtn title="Underline" onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive("underline")}><UnderlineIcon size={16} /></ToolbarBtn>
                <ToolbarBtn title="Strikethrough" onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive("strike")}><Strikethrough size={16} /></ToolbarBtn>
            </div>

            <Divider />

            {/* Add Image Button */}
            <ToolbarBtn
                title="Insert Image"
                onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/*";
                    input.onchange = (e: any) => {
                        const file = e.target.files[0];
                        if (file) {
                            const reader = new FileReader();
                            reader.onload = (readerEvent) => {
                                const base64 = readerEvent.target?.result as string;
                                editor.chain().focus().setImage({ src: base64 }).run();
                            };
                            reader.readAsDataURL(file);
                        }
                    };
                    input.click();
                }}
                isActive={false}
            >
                <ImageIcon size={16} />
            </ToolbarBtn>

            {/* Color Picker */}
            <div style={{ position: "relative" }}>
                <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setIsColorOpen(!isColorOpen); }}
                    className="toolbar-select-btn"
                    style={{ width: "32px", height: "32px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                    <div style={{ width: "18px", height: "18px", background: currentColor, borderRadius: "50%", border: "1px solid #ccc" }} />
                </button>

                {isColorOpen && (
                    <>
                        <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setIsColorOpen(false)} />
                        <div className="toolbar-dropdown" style={{ width: "auto", padding: "16px", left: "-100px", backgroundColor: "#fff" }}>
                            <HexColorPicker
                                color={currentColor}
                                onChange={(color) => editor.chain().focus().setColor(color).run()}
                                style={{ width: "200px", height: "150px" }}
                            />
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "6px", marginTop: "12px" }}>
                                {["#111827", "#ef4444", "#22c55e", "#3b82f6", "#f59e0b", "#6b7280", "#8b5cf6", "#ec4899", "#14b8a6"].map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => {
                                            editor.chain().focus().setColor(color).run();
                                            setIsColorOpen(false);
                                        }}
                                        style={{
                                            width: "20px", height: "20px", borderRadius: "50%",
                                            background: color,
                                            border: currentColor === color ? "2px solid #4f6bed" : "1px solid #e5e7eb",
                                            cursor: "pointer"
                                        }}
                                    />
                                ))}
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if ("EyeDropper" in window) {
                                            try {
                                                // @ts-ignore
                                                const eyeDropper = new window.EyeDropper();
                                                const result = await eyeDropper.open();
                                                editor.chain().focus().setColor(result.sRGBHex).run();
                                                setIsColorOpen(false);
                                            } catch (err) { }
                                        } else {
                                            alert("Your browser does not support the Eyedropper API.");
                                        }
                                    }}
                                    style={{
                                        width: "20px", height: "20px", borderRadius: "50%",
                                        background: "transparent", border: "1px dashed #9ca3af",
                                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
                                    }}
                                    title="Pick color from screen"
                                >
                                    <Pipette size={12} color="#6b7280" />
                                </button>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", borderTop: "1px solid #eee", paddingTop: "12px", marginTop: "12px", gap: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#888", fontWeight: 600 }}>HEX</span>
                                <input
                                    type="text"
                                    value={currentColor}
                                    onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                                    style={{
                                        flex: 1, border: "1px solid #e5e7eb", borderRadius: "4px",
                                        padding: "6px 8px", fontSize: "12px", outline: "none"
                                    }}
                                />
                            </div>
                        </div>
                    </>
                )}
            </div>

            <Divider />

            {/* Alignment Group */}
            <div className="doc-toolbar-group">
                <ToolbarBtn title="Align Left" onClick={() => editor.chain().focus().setTextAlign("left").run()} isActive={editor.isActive({ textAlign: "left" })}><AlignLeft size={16} /></ToolbarBtn>
                <ToolbarBtn title="Align Center" onClick={() => editor.chain().focus().setTextAlign("center").run()} isActive={editor.isActive({ textAlign: "center" })}><AlignCenter size={16} /></ToolbarBtn>
                <ToolbarBtn title="Align Right" onClick={() => editor.chain().focus().setTextAlign("right").run()} isActive={editor.isActive({ textAlign: "right" })}><AlignRight size={16} /></ToolbarBtn>
            </div>

            <Divider />

            {/* Lists & Extras */}
            <div className="doc-toolbar-group">
                <ToolbarBtn title="Bullet List" onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive("bulletList")}><List size={16} /></ToolbarBtn>
                <ToolbarBtn title="Numbered List" onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive("orderedList")}><ListOrdered size={16} /></ToolbarBtn>
                <ToolbarBtn title="Blockquote" onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive("blockquote")}><Quote size={16} /></ToolbarBtn>
            </div>
            <Divider />
            <div className="doc-toolbar-group">
                <ToolbarBtn title="Add Link" onClick={setLink} isActive={editor.isActive("link")}><LinkIcon size={16} /></ToolbarBtn>

                {/* Highlight Color Picker */}
                <div style={{ position: "relative" }}>
                    <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); setIsHighlightOpen(!isHighlightOpen); }}
                        className={`toolbar-select-btn ${editor.isActive("highlight") ? "is-active" : ""}`}
                        style={{ width: "32px", height: "32px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                        <Highlighter size={16} />
                    </button>

                    {isHighlightOpen && (
                        <>
                            <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setIsHighlightOpen(false)} />
                            <div className="toolbar-dropdown" style={{ width: "auto", padding: "12px", left: "-60px" }}>
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
                                    {[
                                        { color: "#fef08a", name: "Yellow" },
                                        { color: "#bbf7d0", name: "Green" },
                                        { color: "#bfdbfe", name: "Blue" },
                                        { color: "#fecaca", name: "Red" },
                                        { color: "#e9d5ff", name: "Purple" },
                                        { color: "#fed7aa", name: "Orange" },
                                        { color: "#fbcfe8", name: "Pink" },
                                        { color: "#e5e7eb", name: "Gray" },
                                    ].map((hl) => (
                                        <button
                                            key={hl.color}
                                            type="button"
                                            onClick={() => {
                                                editor.chain().focus().setHighlight({ color: hl.color }).run();
                                                setIsHighlightOpen(false);
                                            }}
                                            style={{
                                                width: "24px", height: "24px", borderRadius: "50%",
                                                background: hl.color,
                                                border: editor.isActive("highlight", { color: hl.color }) ? "2px solid #4f6bed" : "1px solid #e5e7eb",
                                                cursor: "pointer",
                                                boxShadow: "0 1px 2px rgba(0,0,0,0.05)"
                                            }}
                                            title={hl.name}
                                        />
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        editor.chain().focus().unsetHighlight().run();
                                        setIsHighlightOpen(false);
                                    }}
                                    style={{
                                        display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", padding: "6px",
                                        border: "1px solid #e5e7eb", borderRadius: "6px", background: "transparent",
                                        cursor: "pointer", fontSize: "12px", color: "#374151", width: "100%", justifyContent: "center"
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = "#f3f4f6"}
                                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                                >
                                    <X size={14} /> Remove
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---
interface DocEditorProps {
    boardId: string;
}

export default function DocEditor({ boardId }: DocEditorProps) {
    const navigate = useNavigate();
    const [title, setTitle] = useState("Untitled Document");
    const [isSaving, setIsSaving] = useState(false);

    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const titleInputRef = useRef<HTMLInputElement>(null);

    // ✅ Drag & Drop State
    const [isDragging, setIsDragging] = useState(false);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                underline: false,
                link: false,
            }),
            Underline,
            Link.configure({ openOnClick: false }),
            Placeholder.configure({ placeholder: "Start writing..." }),
            TextAlign.configure({ types: ["heading", "paragraph"] }),
            TextStyle,
            FontFamily,
            FontSize,
            Color,
            Highlight.configure({ multicolor: true }),
            CustomImage.configure({ // ✅ Custom Image Extension
                inline: true,
                allowBase64: true
            }),
        ],
        content: localStorage.getItem(`doc_content_${boardId}`) ? JSON.parse(localStorage.getItem(`doc_content_${boardId}`)!) : "<p></p>",
        onUpdate: ({ editor }) => {
            triggerSave();
            localStorage.setItem(`doc_content_${boardId}`, JSON.stringify(editor.getJSON()));
        },
    });

    // ✅ Save Trigger Function
    const triggerSave = () => {
        setIsSaving(true);
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            setIsSaving(false);
        }, 800);
    };

    // ✅ Drag & Drop Handlers
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = (readerEvent) => {
                const base64 = readerEvent.target?.result as string;
                editor?.chain().focus().setImage({ src: base64 }).run();
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    // ✅ Page load hote hi title bar focus
    useEffect(() => {
        if (titleInputRef.current) {
            titleInputRef.current.focus();
            titleInputRef.current.select();
        }
    }, []);

    useEffect(() => {
        const savedTitle = localStorage.getItem(`doc_title_${boardId}`);
        if (savedTitle) setTitle(savedTitle);

        const recentDocs = JSON.parse(localStorage.getItem("recent_docs") || "[]");
        if (!recentDocs.find((d: any) => d.id === boardId)) {
            recentDocs.unshift({
                id: boardId, title: savedTitle || "Untitled Document",
                type: "document", updatedAt: new Date().toISOString()
            });
            localStorage.setItem("recent_docs", JSON.stringify(recentDocs));
        }
    }, [boardId]);

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTitle = e.target.value;
        setTitle(newTitle);
        localStorage.setItem(`doc_title_${boardId}`, newTitle);

        triggerSave();

        // 1. Recent Docs update karo (for internal use)
        const recentDocs = JSON.parse(localStorage.getItem("recent_docs") || "[]");
        const updatedDocs = recentDocs.map((d: any) =>
            d.id === boardId ? { ...d, title: newTitle, updatedAt: new Date().toISOString() } : d
        );
        localStorage.setItem("recent_docs", JSON.stringify(updatedDocs));

        // 2. Dashboard wale Projects update karo (cosketch-projects)
        const savedProjects = JSON.parse(localStorage.getItem("cosketch-projects") || "[]");
        const updatedProjects = savedProjects.map((p: any) =>
            p.id === boardId ? { ...p, title: newTitle || "Untitled Document" } : p
        );
        localStorage.setItem("cosketch-projects", JSON.stringify(updatedProjects));
    };

    // ✅ PNG Download Function
    const downloadAsPng = async () => {
        const editorElement = document.querySelector(".tiptap-content") as HTMLElement;
        if (!editorElement) return;

        try {
            const { toPng } = await import("html-to-image");
            const dataUrl = await toPng(editorElement, {
                quality: 1,
                backgroundColor: "#ffffff",
                pixelRatio: 2,
            });

            const link = document.createElement("a");
            const safeTitle = (title || "Untitled").trim().substring(0, 20).replace(/\s+/g, "-");
            link.download = `${safeTitle}.png`;
            link.href = dataUrl;
            link.click();
            link.download = `${title || "document"}.png`;
            link.href = dataUrl;
            link.click();
        } catch (error) {
            console.error("Failed to download PNG", error);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#ffffff" }}>
            <AppHeader
                title={title}
                onTitleChange={handleTitleChange}
                idLabel="Document ID"
                idValue={boardId}
                onDownloadPng={downloadAsPng}
                isSaving={isSaving}
                titleInputRef={titleInputRef}
            />

            <main style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: "#f3f4f6", padding: "40px 24px 100px 24px" }}>
                <div style={{ position: "sticky", top: 0, zIndex: 10, display: "flex", justifyContent: "center", width: "100%", marginBottom: "16px" }}>
                    <MenuBar editor={editor} />
                </div>

                <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    style={{
                        width: "100%",
                        maxWidth: "850px",
                        minHeight: "calc(100vh - 80px)", // Screen jitna minimum bhar de
                        height: "max-content", // ✅ Content badhne pe auto-extend hoga
                        background: "#ffffff",
                        boxShadow: "0 4px 20px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.05)",
                        borderRadius: "4px",
                        padding: "80px 100px",
                        flexShrink: 0,
                        marginBottom: "60px",
                        border: isDragging ? "2px dashed #5468ff" : "1px solid transparent",
                        transition: "border 0.2s ease",
                        display: "flex",
                        flexDirection: "column"
                    }}
                >
                    <div style={{ flex: 1 }}>
                        <EditorContent editor={editor} className="tiptap-content" />
                    </div>
                </div>
            </main>
        </div>
    );
}