import Konva from "konva";

// Ek hi probe node se asli text size measure karte hain (canvas aur overlay dono ke liye same size)
const probe = new Konva.Text({ fontFamily: "sans-serif" });

export const measureText = (text: string, fontSize: number) => {
    probe.setAttrs({ text, fontSize });
    return { width: Math.max(probe.width(), 1), height: Math.max(probe.height(), 1) };
};
