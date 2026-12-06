import Konva from "konva";

// Text jitni lambi line tak ja sakta hai (fontSize ka multiple). Isse zyada hone par wrap hota hai.
// fontSize ke saath scale hota hai, isliye resize karne par layout same rehta hai.
export const MAX_TEXT_EM = 20;
export const getMaxTextWidth = (fontSize: number) => fontSize * MAX_TEXT_EM;

// Ek hi probe node se asli text size measure karte hain (canvas, overlay aur textarea teeno ke liye same)
const probe = new Konva.Text({ fontFamily: "sans-serif" });

export const measureText = (text: string, fontSize: number) => {
    const maxW = getMaxTextWidth(fontSize);

    // 1) Bina wrap ke natural width
    probe.setAttrs({ text, fontSize, width: "auto", wrap: "none" });
    const natural = probe.getTextWidth();

    // 2) Max width tak cap karke word-wrap ke saath height nikalo
    const width = Math.max(Math.min(natural + 1, maxW), 1);
    probe.setAttrs({ width, wrap: "word" });

    return { width, height: Math.max(probe.height(), 1) };
};
