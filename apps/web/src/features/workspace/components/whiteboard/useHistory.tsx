import { useState, useCallback, useRef, useEffect } from "react";
import { CanvasShape } from "./types";

export function useHistory(initialShapes: CanvasShape[]) {
    const [history, setHistory] = useState<CanvasShape[][]>([initialShapes]);
    const [pointer, setPointer] = useState(0);
    const isUndoRedoRef = useRef(false);

    // Jab bhi shapes bahar se change hon (aur wo undo/redo na ho), toh naya state save karo
    const saveState = useCallback((newShapes: CanvasShape[]) => {
        if (isUndoRedoRef.current) {
            isUndoRedoRef.current = false;
            return;
        }

        setHistory((prev) => {
            // Agar naya state same hai last state ke, toh save mat karo
            const current = prev[pointer];
            if (JSON.stringify(current) === JSON.stringify(newShapes)) return prev;

            const newHistory = prev.slice(0, pointer + 1);
            newHistory.push(newShapes);
            // Max 50 steps rakho memory bachane ke liye
            if (newHistory.length > 50) newHistory.shift();
            return newHistory;
        });
        setPointer((prev) => Math.min(prev + 1, 49));
    }, [pointer]);

    const undo = useCallback(() => {
        if (pointer > 0) {
            isUndoRedoRef.current = true;
            setPointer(pointer - 1);
            return history[pointer - 1];
        }
        return null;
    }, [history, pointer]);

    const redo = useCallback(() => {
        if (pointer < history.length - 1) {
            isUndoRedoRef.current = true;
            setPointer(pointer + 1);
            return history[pointer + 1];
        }
        return null;
    }, [history, pointer]);

    return {
        saveState,
        undo,
        redo,
        canUndo: pointer > 0,
        canRedo: pointer < history.length - 1,
    };
}