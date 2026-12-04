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
    view,
    setView,
    shapes,
    setShapes,
    state,
    selectedIds,
    setSelectedIds,
}: WhiteboardEditorProps) {
    const handleZoomIn = () => setView((v) => ({ ...v, scale: Math.min(4, v.scale * 1.25) }));
    const handleZoomOut = () => setView((v) => ({ ...v, scale: Math.max(0.25, v.scale / 1.25) }));
    const handleResetView = () => setView({ scale: 1, x: 0, y: 0 });

    return (
        <div className="editor">
            <main className="editor-main">
                <WhiteboardToolbar state={state} />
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