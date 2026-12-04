import { useState } from "react";

export function useWhiteboard() {
    const [tool, setTool] = useState("select");
    const [activeColorPicker, setActiveColorPicker] = useState<"stroke" | "fill" | null>(null);
    const [isFillTransparent, setIsFillTransparent] = useState(false);
    const [fillColor, setFillColor] = useState("#ffffff");
    const [strokeColor, setStrokeColor] = useState("#1e1e1e");
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [strokeStyle, setStrokeStyle] = useState("solid");
    const [sloppiness, setSloppiness] = useState("normal");
    const [opacity, setOpacity] = useState(100);
    const [showAppearance, setShowAppearance] = useState(false);

    return {
        tool, setTool,
        activeColorPicker, setActiveColorPicker,
        isFillTransparent, setIsFillTransparent,
        fillColor, setFillColor,
        strokeColor, setStrokeColor,
        strokeWidth, setStrokeWidth,
        strokeStyle, setStrokeStyle,
        sloppiness, setSloppiness,
        opacity, setOpacity,
        showAppearance, setShowAppearance
    };
}