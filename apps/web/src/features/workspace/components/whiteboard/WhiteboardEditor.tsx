import "./WhiteboardEditor.css";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";
import { WhiteboardToolbar } from "./WhiteboardToolbar";
import { WhiteboardCanvas } from "./WhiteboardCanvas";
import { ViewState, CanvasShape } from "./types";

interface WhiteboardEditorProps {
    view: ViewState;
    setView: React.Dispatch<React.SetStateAction<ViewState>>;
    shapes: CanvasShape[];
    setShapes: React.Dispatch<React.SetStateAction<CanvasShape[]>>;
    state: any;
    selectedIds: string[];
    setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export default function WhiteboardEditor({
    view, setView, shapes, setShapes, state, selectedIds, setSelectedIds,
}: WhiteboardEditorProps) {

    const handleLayerAction = (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => {
        if (selectedIds.length === 0) return;
        setShapes(prev => {
            const selected = prev.filter(s => selectedIds.includes(s.id));
            const others = prev.filter(s => !selectedIds.includes(s.id));

            if (action === "bringToFront") return [...others, ...selected];
            if (action === "sendToBack") return [...selected, ...others];

            // For forward/backward, simple swap logic
            const next = [...prev];
            if (action === "sendBackward") {
                for (let i = 1; i < next.length; i++) {
                    const curr = next[i];
                    const above = next[i - 1];
                    if (curr && above && selectedIds.includes(curr.id) && !selectedIds.includes(above.id)) {
                        next[i] = above;
                        next[i - 1] = curr;
                    }
                }
            } else if (action === "bringForward") {
                for (let i = next.length - 2; i >= 0; i--) {
                    const curr = next[i];
                    const below = next[i + 1];
                    if (curr && below && selectedIds.includes(curr.id) && !selectedIds.includes(below.id)) {
                        next[i] = below;
                        next[i + 1] = curr;
                    }
                }
            }
            return next;
        });
    };

    const handleZoomIn = () => setView((v) => ({ ...v, scale: Math.min(4, v.scale * 1.25) }));
    const handleZoomOut = () => setView((v) => ({ ...v, scale: Math.max(0.25, v.scale / 1.25) }));
    const handleResetView = () => setView({ scale: 1, x: 0, y: 0 });

    return (
        <div className="editor">
            <main className="editor-main">
                <WhiteboardToolbar
                    state={state}
                    selectedIds={selectedIds}
                    onLayerAction={handleLayerAction}
                />
                <section className="editor-canvas-area">
                    <WhiteboardCanvas
                        view={view}
                        setView={setView}
                        shapes={shapes}
                        setShapes={setShapes}
                        tool={state.tool}
                        fillColor={state.fillColor}
                        strokeColor={state.strokeColor}
                        strokeStyle={state.strokeStyle}
                        strokeWidth={state.strokeWidth}
                        isFillTransparent={state.isFillTransparent}
                        selectedIds={selectedIds}
                        setSelectedIds={setSelectedIds}
                        onLayerAction={handleLayerAction}
                    />
                    <div className="editor-zoom-controls">
                        <button className="editor-icon-button" onClick={handleZoomOut} title="Zoom out"><ZoomOut size={18} /></button>
                        <span>{Math.round(view.scale * 100)}%</span>
                        <button className="editor-icon-button" onClick={handleZoomIn} title="Zoom in"><ZoomIn size={18} /></button>
                        <button className="editor-icon-button" onClick={handleResetView} title="Reset view"><Maximize size={17} /></button>
                    </div>
                </section>
            </main>
        </div>
    );
}