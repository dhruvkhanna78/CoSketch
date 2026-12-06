import { HexColorPicker, HexColorInput } from "react-colorful";
import { Pipette, Plus, ArrowDownToLine, ArrowDown, ArrowUp, ArrowUpToLine } from "lucide-react";
import { STROKE_COLORS, BG_COLORS } from "./types";
import { pickColorFromScreen } from "./utils";

interface AppearancePanelProps {
    activeColorPicker: "stroke" | "fill" | null;
    setActiveColorPicker: (val: "stroke" | "fill" | null) => void;
    strokeColor: string;
    setStrokeColor: (c: string) => void;
    fillColor: string;
    setFillColor: (c: string) => void;
    isFillTransparent: boolean;
    setIsFillTransparent: (b: boolean) => void;
    strokeWidth: number;
    setStrokeWidth: (w: number) => void;
    strokeStyle: string;
    setStrokeStyle: (s: string) => void;
    opacity: number;
    setOpacity: (o: number) => void;

    // Naye props Layers ke liye
    selectedIds: string[];
    onLayerAction: (action: "bringToFront" | "sendToBack" | "bringForward" | "sendBackward") => void;
}

export function AppearancePanel(props: AppearancePanelProps) {
    const opacityPercent = Math.round(props.opacity * 100);

    return (
        <div className="appearance-panel">
            {/* STROKE */}
            <div className="appearance-section">
                <span className="appearance-label">Stroke</span>
                <div className="color-swatches">
                    <div className="color-picker-wrapper">
                        <button
                            className={`swatch rainbow-swatch ${props.activeColorPicker === "stroke" ? "active" : ""}`}
                            onClick={() => props.setActiveColorPicker(props.activeColorPicker === "stroke" ? null : "stroke")}
                        >
                            <Plus size={14} color="#000" strokeWidth={3} />
                        </button>
                        {props.activeColorPicker === "stroke" && (
                            <div className="color-picker-popover">
                                <HexColorPicker color={props.strokeColor} onChange={props.setStrokeColor} />
                                <div className="color-picker-input">
                                    <span>HEX</span>
                                    <HexColorInput color={props.strokeColor} onChange={props.setStrokeColor} prefixed />
                                </div>
                            </div>
                        )}
                    </div>
                    <button className="swatch eyedropper-swatch" onClick={() => pickColorFromScreen(props.setStrokeColor)}>
                        <Pipette size={16} color="#333" />
                    </button>
                    {STROKE_COLORS.map((color) => (
                        <button
                            key={color}
                            className={`swatch ${props.strokeColor === color ? "active" : ""}`}
                            style={{ backgroundColor: color }}
                            onClick={() => props.setStrokeColor(color)}
                        />
                    ))}
                </div>
            </div>

            {/* BACKGROUND */}
            <div className="appearance-section">
                <span className="appearance-label">Background</span>
                <div className="color-swatches">
                    <div className="color-picker-wrapper">
                        <button
                            className={`swatch rainbow-swatch ${props.activeColorPicker === "fill" ? "active" : ""}`}
                            onClick={() => props.setActiveColorPicker(props.activeColorPicker === "fill" ? null : "fill")}
                        >
                            <Plus size={14} color="#000" strokeWidth={3} />
                        </button>
                        {props.activeColorPicker === "fill" && (
                            <div className="color-picker-popover">
                                <HexColorPicker
                                    color={props.fillColor}
                                    onChange={(val) => { props.setFillColor(val); props.setIsFillTransparent(false); }}
                                />
                                <div className="color-picker-input">
                                    <span>HEX</span>
                                    <HexColorInput
                                        color={props.fillColor}
                                        onChange={(val) => { props.setFillColor(val); props.setIsFillTransparent(false); }}
                                        prefixed
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                    <button className="swatch eyedropper-swatch" onClick={() => pickColorFromScreen((hex: string) => { props.setFillColor(hex); props.setIsFillTransparent(false); })}>
                        <Pipette size={16} color="#333" />
                    </button>
                    {BG_COLORS.map((color) => (
                        <button
                            key={color}
                            className={`swatch ${!props.isFillTransparent && props.fillColor === color ? "active" : ""}`}
                            style={{ backgroundColor: color }}
                            onClick={() => { props.setFillColor(color); props.setIsFillTransparent(false); }}
                        />
                    ))}
                    <button
                        className={`swatch checkerboard ${props.isFillTransparent ? "active" : ""}`}
                        onClick={() => props.setIsFillTransparent(true)}
                    />
                </div>
            </div>

            {/* STROKE WIDTH */}
            <div className="appearance-section">
                <span className="appearance-label">Stroke width</span>
                <div className="button-group">
                    <button className={`icon-toggle ${props.strokeWidth === 1 ? "active" : ""}`} onClick={() => props.setStrokeWidth(1)}>
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                    <button className={`icon-toggle ${props.strokeWidth === 2 ? "active" : ""}`} onClick={() => props.setStrokeWidth(2)}>
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                    </button>
                    <button className={`icon-toggle ${props.strokeWidth === 4 ? "active" : ""}`} onClick={() => props.setStrokeWidth(4)}>
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
                    </button>
                </div>
            </div>

            {/* STROKE STYLE */}
            <div className="appearance-section">
                <span className="appearance-label">Stroke style</span>
                <div className="button-group">
                    <button className={`icon-toggle ${props.strokeStyle === "solid" ? "active" : ""}`} onClick={() => props.setStrokeStyle("solid")}>
                        <svg width="16" height="16" viewBox="0 0 16 16">
                            <path d="M2 8h12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                    </button>
                    <button className={`icon-toggle ${props.strokeStyle === "dashed" ? "active" : ""}`} onClick={() => props.setStrokeStyle("dashed")}>
                        <svg width="16" height="16" viewBox="0 0 16 16">
                            <path d="M2 8h3 M7 8h3 M12 8h2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                    </button>
                    <button className={`icon-toggle ${props.strokeStyle === "dotted" ? "active" : ""}`} onClick={() => props.setStrokeStyle("dotted")}>
                        <svg width="16" height="16" viewBox="0 0 16 16">
                            <path d="M2 8h0 M6 8h0 M10 8h0 M14 8h0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* OPACITY */}
            <div className="appearance-section">
                <span className="appearance-label">Opacity</span>
                <div className="slider-container">
                    <input
                        type="range" min="0" max="100"
                        value={opacityPercent}
                        onChange={(e) => props.setOpacity(Number(e.target.value) / 100)}
                        className="opacity-slider"
                        style={{ background: `linear-gradient(to right, #5b21b6 ${opacityPercent}%, #e2e8f0 ${opacityPercent}%)` }}
                    />
                    <div className="slider-labels">
                        <span>0</span>
                        <span>{opacityPercent}%</span>
                    </div>
                </div>
            </div>

            {/* LAYERS (NEW) */}
            <div className="appearance-section">
                <span className="appearance-label">Layers</span>
                <div className="button-group">
                    <button
                        className="icon-toggle"
                        disabled={props.selectedIds.length === 0}
                        onClick={() => props.onLayerAction("sendToBack")}
                        title="Send to back"
                    >
                        <ArrowDownToLine size={18} />
                    </button>
                    <button
                        className="icon-toggle"
                        disabled={props.selectedIds.length === 0}
                        onClick={() => props.onLayerAction("sendBackward")}
                        title="Send backward"
                    >
                        <ArrowDown size={18} />
                    </button>
                    <button
                        className="icon-toggle"
                        disabled={props.selectedIds.length === 0}
                        onClick={() => props.onLayerAction("bringForward")}
                        title="Bring forward"
                    >
                        <ArrowUp size={18} />
                    </button>
                    <button
                        className="icon-toggle"
                        disabled={props.selectedIds.length === 0}
                        onClick={() => props.onLayerAction("bringToFront")}
                        title="Bring to front"
                    >
                        <ArrowUpToLine size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}