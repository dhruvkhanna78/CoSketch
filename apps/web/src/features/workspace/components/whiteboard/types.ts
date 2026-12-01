export interface CanvasPosition {
    x: number;
    y: number;
}

export interface RectangleShape {
    id: string;
    type: "rectangle";
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    strokeStyle?: string;
}

export interface CircleShape {
    id: string;
    type: "circle";
    x: number;
    y: number;
    radius: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    strokeStyle?: string;
}

export interface EllipseShape {
    id: string;
    type: "ellipse";
    x: number;
    y: number;
    radiusX: number;
    radiusY: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    strokeStyle?: string;
}

export interface LineShape {
    id: string;
    type: "line";
    points: [number, number, number, number];
    stroke: string;
    strokeWidth: number;
    strokeStyle?: string;
}

export type CanvasShape = RectangleShape | CircleShape | EllipseShape | LineShape;

export interface ViewState {
    scale: number;
    x: number;
    y: number;
}

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;
export const ZOOM_FACTOR = 1.25;

export const STROKE_COLORS = ["#1e1e1e", "#ef4444", "#22c55e", "#3b82f6", "#f59e0b"];
export const BG_COLORS = ["#ffffff", "#fecaca", "#bbf7d0", "#bfdbfe", "#fef08a"];