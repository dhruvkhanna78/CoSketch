import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, CSSProperties } from "react";
import { createPortal } from "react-dom";
import Image from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { Crop as CropIcon, RotateCcw, WrapText } from "lucide-react";
import "./CustomImage.css";

// Crop is stored as fractions (0 to 1) of the original image, so it is non-destructive
type CropRect = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

const FULL: CropRect = { x: 0, y: 0, w: 1, h: 1 };
const MIN_WIDTH = 60;
const MIN_CROP = 0.05;
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

// Tracks a pointer drag. Escape or pointercancel aborts it.
function startDrag(
    e: ReactPointerEvent,
    onMove: (dx: number, dy: number) => void,
    onEnd?: (cancelled: boolean) => void
) {
    e.preventDefault();
    e.stopPropagation();
    const { clientX, clientY } = e;
    const move = (ev: PointerEvent) => onMove(ev.clientX - clientX, ev.clientY - clientY);
    const finish = (cancelled: boolean) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", key, true);
        onEnd?.(cancelled);
    };
    const up = () => finish(false);
    const cancel = () => finish(true);
    const key = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") finish(true);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
}

// --- CROP MODAL (document never moves while cropping) ---
const PRESETS = [
    { label: "Free", ratio: null },
    { label: "1:1", ratio: 1 },
    { label: "4:3", ratio: 4 / 3 },
    { label: "16:9", ratio: 16 / 9 },
];

function CropModal({ src, natural, initial, onApply, onCancel }: {
    src: string;
    natural: Size;
    initial: CropRect;
    onApply: (c: CropRect) => void;
    onCancel: () => void;
}) {
    const [crop, setCrop] = useState<CropRect>(initial);
    const [ratio, setRatio] = useState<number | null>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const aspect = natural.w / natural.h;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" && e.key !== "Enter") return;
            e.preventDefault();
            e.stopPropagation();
            if (e.key === "Escape") onCancel();
            else onApply(crop);
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [crop, onApply, onCancel]);

    const choosePreset = (r: number | null) => {
        setRatio(r);
        if (r === null) return;
        const k = aspect / r; // h = w * k
        const w = Math.min(1, 1 / k);
        const h = w * k;
        setCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
    };

    const drag = (e: ReactPointerEvent, mode: string) => {
        const box = stageRef.current!.getBoundingClientRect();
        const c = crop;
        startDrag(e, (px, py) => {
            const dx = px / box.width;
            const dy = py / box.height;
            if (mode === "move") {
                setCrop({ ...c, x: clamp(c.x + dx, 0, 1 - c.w), y: clamp(c.y + dy, 0, 1 - c.h) });
                return;
            }
            const west = mode.includes("w");
            const north = mode.includes("n");
            if (ratio !== null) {
                const k = aspect / ratio;
                const ax = west ? c.x + c.w : c.x;
                const ay = north ? c.y + c.h : c.y;
                const maxW = Math.min(west ? ax : 1 - ax, (north ? ay : 1 - ay) / k);
                const w = clamp(c.w + (west ? -dx : dx), Math.min(MIN_CROP, maxW), maxW);
                const h = w * k;
                setCrop({ x: west ? ax - w : ax, y: north ? ay - h : ay, w, h });
                return;
            }
            let left = c.x, top = c.y, right = c.x + c.w, bottom = c.y + c.h;
            if (west) left = clamp(left + dx, 0, right - MIN_CROP);
            if (mode.includes("e")) right = clamp(right + dx, left + MIN_CROP, 1);
            if (north) top = clamp(top + dy, 0, bottom - MIN_CROP);
            if (mode.includes("s")) bottom = clamp(bottom + dy, top + MIN_CROP, 1);
            setCrop({ x: left, y: top, w: right - left, h: bottom - top });
        });
    };

    const handles = ratio === null
        ? ["nw", "n", "ne", "e", "se", "s", "sw", "w"]
        : ["nw", "ne", "se", "sw"];

    return createPortal(
        <div className="crop-overlay">
            <div className="crop-dialog" role="dialog" aria-modal="true" aria-label="Crop image">
                <div className="crop-stage" ref={stageRef}>
                    <img src={src} alt="" draggable={false} />
                    <div className="crop-shade">
                        <div style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} />
                    </div>
                    <div
                        className="crop-box"
                        onPointerDown={(e) => drag(e, "move")}
                        style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                    >
                        {handles.map((h) => (
                            <span key={h} className={`img-handle ${h}`} onPointerDown={(e) => drag(e, h)} />
                        ))}
                    </div>
                </div>

                <div className="crop-actions">
                    {PRESETS.map((p) => (
                        <button key={p.label} type="button" className={ratio === p.ratio ? "active" : ""} onClick={() => choosePreset(p.ratio)}>
                            {p.label}
                        </button>
                    ))}
                    <button type="button" onClick={() => { setRatio(null); setCrop(FULL); }}>Reset</button>
                    <span style={{ flex: 1 }} />
                    <button type="button" onClick={onCancel}>Cancel</button>
                    <button type="button" className="primary" onClick={() => onApply(crop)}>Apply</button>
                </div>
            </div>
        </div>,
        document.body
    );
}

// --- IMAGE NODE VIEW ---
function ImageView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
    const src: string = node.attrs.src;
    const crop: CropRect = node.attrs.crop || FULL;
    // parseFloat also handles old saved values like "300px" or "auto"
    const width: number | null = parseFloat(node.attrs.width) || null;

    const [natural, setNatural] = useState<Size | null>(null);
    const [preview, setPreview] = useState<number | null>(null);
    const [align, setAlign] = useState("left");
    const [cropping, setCropping] = useState(false);
    const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
    const frameRef = useRef<HTMLSpanElement>(null);

    const ratio = natural ? (natural.w * crop.w) / (natural.h * crop.h) : null;
    const shownWidth = width ?? (natural ? natural.w * crop.w : null);

    // x / y are set only after the image has been dragged ("free" mode)
    const saved = node.attrs.x != null && node.attrs.y != null
        ? { x: node.attrs.x as number, y: node.attrs.y as number }
        : null;
    const pos = dragPos ?? saved;

    const maxWidth = () => editor.view.dom.clientWidth;

    const select = () => {
        const at = getPos();
        if (typeof at === "number") {
            editor.chain().focus(undefined, { scrollIntoView: false }).setNodeSelection(at).run();
        }
    };

    // Save once, then keep the image selected
    const commit = (attrs: Record<string, unknown>) => {
        // a free image must not stick out of the right edge after getting bigger
        if (saved && typeof attrs.width === "number") {
            const x = typeof attrs.x === "number" ? attrs.x : saved.x;
            attrs = { ...attrs, x: clamp(x, 0, Math.max(0, maxWidth() - attrs.width)) };
        }
        updateAttributes(attrs);
        select();
    };

    // Drag the picture itself to place it anywhere on the page
    const move = (e: ReactPointerEvent) => {
        if (e.button !== 0 || !editor.isEditable) return;
        const frame = frameRef.current!.getBoundingClientRect();
        const page = editor.view.dom.getBoundingClientRect();
        const startX = frame.left - page.left;
        const startY = frame.top - page.top;
        const maxX = Math.max(0, page.width - frame.width);
        const maxY = Math.max(0, page.height - frame.height);
        let next: { x: number; y: number } | null = null;
        startDrag(
            e,
            (dx, dy) => {
                if (!next && Math.hypot(dx, dy) < 4) return;
                next = {
                    x: Math.round(clamp(startX + dx, 0, maxX)),
                    y: Math.round(clamp(startY + dy, 0, maxY)),
                };
                setDragPos(next);
            },
            (cancelled) => {
                setDragPos(null);
                if (next && !cancelled) {
                    // ✅ Direct updateAttributes call karo, commit() se mat karo
                    updateAttributes({
                        x: next.x,
                        y: next.y,
                        width: Math.round(frame.width),
                        height: null
                    });
                }
                select();
            }
        );
    };

    // Google Docs style: only an outline moves while dragging, content reflows once on release
    const resize = (e: ReactPointerEvent, handle: string) => {
        const frame = frameRef.current!;
        const start = frame.offsetWidth;
        const max = maxWidth();
        // a free image keeps the opposite edge fixed, like in design tools
        const textAlign = saved
            ? (handle.includes("w") ? "right" : "left")
            : getComputedStyle(frame).textAlign;
        const direction = handle.includes("e") ? 1 : -1;
        const factor = textAlign === "center" ? 2 : 1;
        let next = start;
        setAlign(textAlign);
        setPreview(start);
        startDrag(
            e,
            (dx) => {
                next = Math.round(clamp(start + dx * direction * factor, MIN_WIDTH, max));
                setPreview(next);
            },
            (cancelled) => {
                setPreview(null);
                if (cancelled || next === start) return;
                const shift = saved && handle.includes("w") ? { x: saved.x + start - next } : {};
                commit({ width: next, height: null, ...shift });
            }
        );
    };

    const openCrop = () => {
        editor.commands.blur(); // stop typing from replacing the selected image
        setCropping(true);
    };

    const applyCrop = (next: CropRect) => {
        // Keep the same zoom level, so the picture does not suddenly grow after cropping
        const current = frameRef.current?.offsetWidth || shownWidth || maxWidth();
        const nextWidth = Math.round(clamp((current / crop.w) * next.w, MIN_WIDTH, maxWidth()));
        setCropping(false);
        commit({ crop: next, width: nextWidth, height: null });
    };

    const ghostStyle: CSSProperties = {
        width: preview ?? 0,
        height: preview && ratio ? preview / ratio : 0,
        ...(align === "center"
            ? { left: "50%", transform: "translateX(-50%)" }
            : align === "right" || align === "end"
                ? { right: 0 }
                : { left: 0 }),
    };

    return (
        <NodeViewWrapper
            as="span"
            className={`img-node ${pos ? "free" : ""}`}
            style={pos ? { left: pos.x, top: pos.y, width: shownWidth ?? undefined } : undefined}
        >
            <span
                ref={frameRef}
                className={`img-frame ${selected ? "selected" : ""}`}
                style={{ width: shownWidth ?? undefined }}
                onDoubleClick={() => editor.isEditable && natural && openCrop()}
            >
                <span className="img-clip" style={{ aspectRatio: ratio ?? undefined }} onPointerDown={move}>
                    <img
                        src={src}
                        alt={node.attrs.alt || ""}
                        draggable={false}
                        onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                        style={{
                            width: `${100 / crop.w}%`,
                            transform: `translate(${-crop.x * 100}%, ${-crop.y * 100}%)`,
                        }}
                    />
                </span>

                {selected && editor.isEditable && natural && (
                    <>
                        <span className="img-bar" contentEditable={false} onMouseDown={(e) => e.preventDefault()}>
                            <button type="button" onClick={openCrop}><CropIcon size={14} /> Crop</button>
                            {[25, 50, 100].map((p) => (
                                <button key={p} type="button" onClick={() => commit({ width: Math.round((maxWidth() * p) / 100), height: null })}>
                                    {p}%
                                </button>
                            ))}
                            {saved && (
                                <button type="button" title="Put back in text" onClick={() => commit({ x: null, y: null })}>
                                    <WrapText size={14} /> Inline
                                </button>
                            )}
                            <button type="button" title="Reset image" onClick={() => commit({ crop: null, width: null, height: null })}>
                                <RotateCcw size={14} />
                            </button>
                        </span>
                        {["nw", "ne", "se", "sw", "e", "w"].map((h) => (
                            <span key={h} className={`img-handle ${h}`} onPointerDown={(e) => resize(e, h)} />
                        ))}
                    </>
                )}

                {preview !== null && (
                    <span className="img-ghost" style={ghostStyle}>
                        <span>{preview} × {ratio ? Math.round(preview / ratio) : "?"}</span>
                    </span>
                )}
            </span>

            {cropping && natural && (
                <CropModal src={src} natural={natural} initial={crop} onApply={applyCrop} onCancel={() => setCropping(false)} />
            )}
        </NodeViewWrapper>
    );
}

export const CustomImage = Image.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            width: {
                default: null,
                parseHTML: (el) => parseFloat(el.getAttribute("width") || el.style.width) || null,
                renderHTML: (attrs) => (attrs.width ? { width: parseFloat(attrs.width) || null } : {}),
            },
            height: {
                default: null,
                renderHTML: () => ({}), // height now follows the aspect ratio
            },
            x: {
                default: null,
                parseHTML: (el) => (el.hasAttribute("data-x") ? Number(el.getAttribute("data-x")) : null),
                renderHTML: (attrs) => (attrs.x != null ? { "data-x": attrs.x } : {}),
            },
            y: {
                default: null,
                parseHTML: (el) => (el.hasAttribute("data-y") ? Number(el.getAttribute("data-y")) : null),
                renderHTML: (attrs) => (attrs.y != null ? { "data-y": attrs.y } : {}),
            },
            crop: {
                default: null,
                parseHTML: (el) => {
                    try {
                        return JSON.parse(el.getAttribute("data-crop") || "null");
                    } catch {
                        return null;
                    }
                },
                renderHTML: (attrs) => (attrs.crop ? { "data-crop": JSON.stringify(attrs.crop) } : {}),
            },
        };
    },
    addNodeView() {
        return ReactNodeViewRenderer(ImageView);
    },
});
