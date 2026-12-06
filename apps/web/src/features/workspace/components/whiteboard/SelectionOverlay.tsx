import { useEffect, useLayoutEffect, useRef, useState, RefObject } from "react";
import Konva from "konva";
import { CanvasShape, CanvasPosition, ViewState } from "./types";
import { measureText } from "./textMetrics";

const ACCENT = "#4f6bed";
const MIN_SIZE = 6;
const MIN_FONT_SIZE = 4;

type Frame = { cx: number; cy: number; w: number; h: number; angle: number };
type Handle = { kind: "resize"; hx: number; hy: number } | { kind: "rotate" } | { kind: "end"; index: 0 | 1 };

const rotate = (p: CanvasPosition, deg: number): CanvasPosition => {
    const r = (deg * Math.PI) / 180;
    return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) };
};
const add = (a: CanvasPosition, b: CanvasPosition) => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: CanvasPosition, b: CanvasPosition) => ({ x: a.x - b.x, y: a.y - b.y });

const worldPoints = (points: number[], angle: number) => {
    const out: CanvasPosition[] = [];
    for (let i = 0; i < points.length; i += 2) out.push(rotate({ x: points[i]!, y: points[i + 1]! }, angle));
    return out;
};

const extent = (pts: CanvasPosition[]) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    return { minX, minY, maxX, maxY };
};

const shapeFrame = (s: CanvasShape): Frame => {
    const angle = s.rotation || 0;
    if (s.type === "rectangle") {
        const c = add({ x: s.x, y: s.y }, rotate({ x: s.width / 2, y: s.height / 2 }, angle));
        return { cx: c.x, cy: c.y, w: s.width, h: s.height, angle };
    }
    if (s.type === "circle") return { cx: s.x, cy: s.y, w: s.radius * 2, h: s.radius * 2, angle };
    if (s.type === "ellipse") return { cx: s.x, cy: s.y, w: s.radiusX * 2, h: s.radiusY * 2, angle };

    // Text: asli measured size (canvas ke Konva.Text se match karta hai)
    if (s.type === "text") {
        const { width: w, height: h } = measureText(s.text, s.fontSize || 20);
        const c = add({ x: s.x, y: s.y }, rotate({ x: w / 2, y: h / 2 }, angle));
        return { cx: c.x, cy: c.y, w, h, angle };
    }

    const e = extent(worldPoints(s.points, 0));
    const c = rotate({ x: (e.minX + e.maxX) / 2, y: (e.minY + e.maxY) / 2 }, angle);
    return { cx: c.x, cy: c.y, w: e.maxX - e.minX, h: e.maxY - e.minY, angle };
};

const corners = (f: Frame) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add({ x: f.cx, y: f.cy }, rotate({ x: (x! * f.w) / 2, y: (y! * f.h) / 2 }, f.angle)));

const selectionFrame = (shapes: CanvasShape[]): Frame => {
    if (shapes.length === 1) return shapeFrame(shapes[0]!);
    const e = extent(shapes.flatMap(s => (s.type === "line" || s.type === "path" ? worldPoints(s.points, s.rotation || 0) : corners(shapeFrame(s)))));
    return { cx: (e.minX + e.maxX) / 2, cy: (e.minY + e.maxY) / 2, w: e.maxX - e.minX, h: e.maxY - e.minY, angle: 0 };
};

const transformShape = (s: CanvasShape, map: (p: CanvasPosition) => CanvasPosition, angle: number, sx: number, sy: number): CanvasShape => {
    if (s.type === "line" || s.type === "path") {
        const points = worldPoints(s.points, s.rotation || 0).flatMap(p => { const q = rotate(map(p), -angle); return [q.x, q.y]; });
        return { ...s, points, rotation: angle } as CanvasShape;
    }

    if (s.type === "text") {
        const f = shapeFrame(s);
        const c = map({ x: f.cx, y: f.cy });
        // Text hamesha uniform scale hota hai (font size badalta hai)
        const scale = Math.abs(sx - 1) >= Math.abs(sy - 1) ? sx : sy;
        const newFontSize = Math.max(MIN_FONT_SIZE, (s.fontSize || 20) * scale);
        const { width: nw, height: nh } = measureText(s.text, newFontSize);
        // Rotation ko dhyan mein rakhke top-left origin nikalo
        const origin = sub(c, rotate({ x: nw / 2, y: nh / 2 }, angle));
        return { ...s, x: origin.x, y: origin.y, fontSize: newFontSize, rotation: angle };
    }

    const f = shapeFrame(s);
    const c = map({ x: f.cx, y: f.cy });
    const w = f.w * sx, h = f.h * sy;
    if (s.type === "rectangle") {
        const origin = sub(c, rotate({ x: w / 2, y: h / 2 }, angle));
        return { ...s, x: origin.x, y: origin.y, width: w, height: h, rotation: angle };
    }
    if (s.type === "circle" && Math.abs(w - h) < 0.01) return { ...s, x: c.x, y: c.y, radius: w / 2, rotation: angle };
    return { ...s, type: "ellipse", x: c.x, y: c.y, radiusX: w / 2, radiusY: h / 2, rotation: angle } as CanvasShape;
};

type Modifiers = { shiftKey: boolean; altKey: boolean };

const resizeShapes = (shapes: CanvasShape[], f: Frame, hx: number, hy: number, pointer: CanvasPosition, mod: Modifiers) => {
    const center = { x: f.cx, y: f.cy };
    const p = rotate(sub(pointer, center), -f.angle);
    const anchor = mod.altKey ? { x: 0, y: 0 } : { x: (-hx * f.w) / 2, y: (-hy * f.h) / 2 };
    const spanX = mod.altKey ? f.w / 2 : f.w;
    const spanY = mod.altKey ? f.h / 2 : f.h;
    const factor = (distance: number, span: number, size: number) => (span < 0.01 ? 1 : Math.max(Math.min(1, MIN_SIZE / size), distance / span));

    let sx = hx ? factor((p.x - anchor.x) * hx, spanX, f.w) : 1;
    let sy = hy ? factor((p.y - anchor.y) * hy, spanY, f.h) : 1;

    // Text ho ya multi-select ho ya shift dabaya ho: proportional resize
    const uniform = shapes.length > 1 || mod.shiftKey || shapes.some(s => s.type === "text");
    if (uniform) {
        let s = hx ? sx : sy;
        if (hx && hy) {
            const dx = hx * spanX, dy = hy * spanY;
            s = factor((p.x - anchor.x) * dx + (p.y - anchor.y) * dy, dx * dx + dy * dy, Math.min(f.w, f.h) || 1);
        }
        sx = sy = s;
    }

    const fixed = add(center, rotate(anchor, f.angle));
    const map = (q: CanvasPosition) => {
        const local = rotate(sub(q, fixed), -f.angle);
        return add(fixed, rotate({ x: local.x * sx, y: local.y * sy }, f.angle));
    };
    return shapes.map(s => transformShape(s, map, s.rotation || 0, sx, sy));
};

const rotateShapes = (shapes: CanvasShape[], f: Frame, from: CanvasPosition, to: CanvasPosition, shift: boolean) => {
    const center = { x: f.cx, y: f.cy };
    const heading = (p: CanvasPosition) => (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;
    let target = f.angle + heading(to) - heading(from);
    if (shift) target = Math.round(target / 15) * 15;
    else if (Math.abs(target - Math.round(target / 90) * 90) < 2) target = Math.round(target / 90) * 90;
    const delta = target - f.angle;
    const map = (q: CanvasPosition) => add(center, rotate(sub(q, center), delta));
    return {
        angle: target,
        shapes: shapes.map(s => transformShape(s, map, s.type === "line" ? 0 : (s.rotation || 0) + delta, 1, 1)),
    };
};

const moveEnd = (s: CanvasShape, index: 0 | 1, pointer: CanvasPosition, shift: boolean): CanvasShape => {
    if (s.type !== "line") return s;
    const ends = worldPoints(s.points, s.rotation || 0);
    const fixed = ends[1 - index]!;
    let next = pointer;
    if (shift) {
        const d = sub(pointer, fixed);
        const angle = (Math.round(Math.atan2(d.y, d.x) / (Math.PI / 12)) * Math.PI) / 12;
        const length = Math.hypot(d.x, d.y);
        next = { x: fixed.x + length * Math.cos(angle), y: fixed.y + length * Math.sin(angle) };
    }
    const [a, b] = index === 0 ? [next, fixed] : [fixed, next];
    return { ...s, points: [a.x, a.y, b.x, b.y], rotation: 0 };
};

const paint = (stage: Konva.Stage, s: CanvasShape) => {
    const node = stage.findOne(`#${s.id}`);
    if (!node) return;
    const rotation = s.rotation || 0;
    if (s.type === "line" || s.type === "path") node.setAttrs({ points: s.points, rotation });
    else if (s.type === "rectangle") node.setAttrs({ x: s.x, y: s.y, width: s.width, height: s.height, rotation });
    else if (s.type === "text") node.setAttrs({ x: s.x, y: s.y, text: s.text, fontSize: s.fontSize, rotation });
    else node.setAttrs({ x: s.x, y: s.y, radiusX: s.type === "circle" ? s.radius : s.radiusX, radiusY: s.type === "circle" ? s.radius : s.radiusY, rotation });
};

const resizeCursor = (hx: number, hy: number, angle: number) => {
    const heading = (Math.atan2(hy, hx) * 180) / Math.PI + angle;
    return ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"][((Math.round(heading / 45) % 4) + 4) % 4]!;
};

interface Props {
    stageRef: RefObject<Konva.Stage | null>;
    view: ViewState;
    width: number;
    height: number;
    shapes: CanvasShape[];
    setShapes: React.Dispatch<React.SetStateAction<CanvasShape[]>>;
}

export function SelectionOverlay({ stageRef, view, width, height, shapes, setShapes }: Props) {
    const svgRef = useRef<SVGSVGElement>(null);
    const [preview, setPreview] = useState<{ shapes: CanvasShape[]; frame: Frame | null; label: string; pointer: CanvasPosition } | null>(null);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const stopRef = useRef<(() => void) | null>(null);
    const key = shapes.map(s => s.id).join();

    useEffect(() => () => stopRef.current?.(), []);

    useLayoutEffect(() => {
        setOffset({ x: 0, y: 0 });
        const first = shapes[0];
        const node = first && stageRef.current?.findOne(`#${first.id}`);
        if (!first || !node) return;
        const linear = first.type === "line" || first.type === "path";
        node.on("xChange.selection yChange.selection", () => {
            if (!stopRef.current) setOffset({ x: node.x() - (linear ? 0 : first.x), y: node.y() - (linear ? 0 : first.y) });
        });
        return () => { node.off(".selection"); };
    }, [shapes[0], key, stageRef]);

    const current = preview?.shapes ?? shapes;
    if (!current.length) return null;

    const soloLine = current.length === 1 && current[0]!.type === "line" ? current[0] : null;
    const frame = preview?.frame ?? selectionFrame(current);
    const toScreen = (p: CanvasPosition) => ({ x: (p.x + offset.x) * view.scale + view.x, y: (p.y + offset.y) * view.scale + view.y });

    const toWorld = (e: { clientX: number; clientY: number }): CanvasPosition => {
        const rect = svgRef.current!.getBoundingClientRect();
        const x = ((e.clientX - rect.left) * width) / (rect.width || width);
        const y = ((e.clientY - rect.top) * height) / (rect.height || height);
        return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
    };

    const start = (handle: Handle, cursor: string) => (event: React.PointerEvent) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const base = shapes;
        const f = selectionFrame(base);
        const down = toWorld(event);
        let grab = { x: 0, y: 0 };
        if (handle.kind === "resize") grab = sub(add({ x: f.cx, y: f.cy }, rotate({ x: (handle.hx * f.w) / 2, y: (handle.hy * f.h) / 2 }, f.angle)), down);
        if (handle.kind === "end" && base[0]!.type === "line") grab = sub(worldPoints(base[0]!.points, base[0]!.rotation || 0)[handle.index]!, down);
        let result: CanvasShape[] | null = null;

        const move = (e: PointerEvent) => {
            const stage = stageRef.current;
            if (!stage) return;
            const world = toWorld(e);
            let nextFrame: Frame | null = null;
            let label = "";
            if (handle.kind === "resize") {
                result = resizeShapes(base, f, handle.hx, handle.hy, add(world, grab), e);
                const nf = selectionFrame(result);
                label = `${Math.round(nf.w)} × ${Math.round(nf.h)}`;
            } else if (handle.kind === "rotate") {
                const r = rotateShapes(base, f, down, world, e.shiftKey);
                result = r.shapes;
                nextFrame = { ...f, angle: r.angle };
                label = `${((Math.round(r.angle) % 360) + 360) % 360}°`;
            } else {
                result = [moveEnd(base[0]!, handle.index, add(world, grab), e.shiftKey)];
            }
            result.forEach(s => paint(stage, s));
            const rect = svgRef.current!.getBoundingClientRect();
            setPreview({ shapes: result, frame: nextFrame, label, pointer: { x: e.clientX - rect.left, y: e.clientY - rect.top } });
        };
        const stop = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            document.body.style.cursor = "";
            stopRef.current = null;
        };
        const up = () => {
            stop();
            setPreview(null);
            if (!result) return;
            const changed = new Map(result.map(s => [s.id, s]));
            setShapes(all => all.map(s => changed.get(s.id) ?? s));
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
        document.body.style.cursor = cursor;
        stopRef.current = stop;
    };

    const dot = (p: CanvasPosition, handle: Handle, cursor: string, name: string, filled = false) => (
        <g key={name} data-handle={name} onPointerDown={start(handle, cursor)} style={{ cursor, pointerEvents: "all", touchAction: "none" }}>
            <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
            <circle cx={p.x} cy={p.y} r={filled ? 6.5 : 5.5} fill={filled ? ACCENT : "#fff"} stroke={filled ? "#fff" : ACCENT} strokeWidth={filled ? 2 : 1.5} />
        </g>
    );

    let content: React.ReactNode;
    if (soloLine && soloLine.type === "line") {
        content = worldPoints(soloLine.points, soloLine.rotation || 0).map((p, i) => dot(toScreen(p), { kind: "end", index: i as 0 | 1 }, "crosshair", `end-${i}`));
    } else {
        const c = toScreen({ x: frame.cx, y: frame.cy });
        const pad = 4 + (current.length === 1 ? ((current[0]!.type === "text" ? 0 : current[0]!.strokeWidth) * view.scale) / 2 : 0);
        const hw = (frame.w * view.scale) / 2 + pad, hh = (frame.h * view.scale) / 2 + pad;
        const at = (x: number, y: number) => add(c, rotate({ x, y }, frame.angle));
        const group = current.length > 1;
        const hasText = current.some(s => s.type === "text");

        // Text sirf proportional resize hota hai, isliye uske side handles nahi dikhate
        const sides = group || hasText ? [] : [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([hx, hy]) => {
            const horizontal = hy !== 0;
            const mid = at(hx! * hw, hy! * hh);
            const a = at(horizontal ? -hw : hx! * hw, horizontal ? hy! * hh : -hh);
            const b = at(horizontal ? hw : hx! * hw, horizontal ? hy! * hh : hh);
            const cursor = resizeCursor(hx!, hy!, frame.angle);
            const w = horizontal ? 22 : 7, h = horizontal ? 7 : 22;
            return (
                <g key={`${hx},${hy}`} data-handle={`side${hx},${hy}`} onPointerDown={start({ kind: "resize", hx: hx!, hy: hy! }, cursor)} style={{ cursor, pointerEvents: "all", touchAction: "none" }}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={12} />
                    <rect x={mid.x - w / 2} y={mid.y - h / 2} width={w} height={h} rx={3.5} fill="#fff" stroke={ACCENT} strokeWidth={1.5} transform={`rotate(${frame.angle} ${mid.x} ${mid.y})`} />
                </g>
            );
        });
        const knob = at(0, -hh - 28), top = at(0, -hh);
        content = (
            <>
                <polygon points={[at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)].map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={ACCENT} strokeWidth={1.5} />
                <line x1={top.x} y1={top.y} x2={knob.x} y2={knob.y} stroke={ACCENT} strokeWidth={1.5} />
                {sides}
                {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([hx, hy]) => dot(at(hx! * hw, hy! * hh), { kind: "resize", hx: hx!, hy: hy! }, resizeCursor(hx!, hy!, frame.angle), `corner${hx},${hy}`))}
                {dot(knob, { kind: "rotate" }, "grab", "rotate", true)}
            </>
        );
    }

    return (
        <>
            <svg ref={svgRef} width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "hidden", pointerEvents: "none" }}>
                {content}
            </svg>
            {preview?.label && (
                <div style={{ position: "absolute", left: preview.pointer.x + 14, top: preview.pointer.y + 14, pointerEvents: "none", padding: "3px 8px", borderRadius: 6, background: "#111827", color: "#fff", font: "500 12px system-ui, sans-serif", whiteSpace: "nowrap" }}>{preview.label}</div>
            )}
        </>
    );
}
