import { useRef, useEffect, useState, type MouseEvent, type TouchEvent } from 'react';
import './SignaturePad.css';

interface SignaturePadProps {
    width?: number;
    height?: number;
    onSave: (dataUrl: string) => void;
    onClear?: () => void;
    initialSignature?: string;
}

export const SignaturePad = ({
    width = 600,
    height = 200,
    onSave,
    onClear,
    initialSignature
}: SignaturePadProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        // Adapter le canvas à la largeur du conteneur
        const containerWidth = container.offsetWidth || width;
        canvas.width = containerWidth;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Configuration du canvas
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Charger signature initiale si disponible
        if (initialSignature) {
            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                setHasSignature(true);
            };
            img.src = initialSignature;
        }
    }, [initialSignature, width, height]);

    const getMousePos = (e: MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const getTouchPos = (e: TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0];
        return {
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top
        };
    };

    const startDrawing = (x: number, y: number) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx) return;

        setIsDrawing(true);
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const draw = (x: number, y: number) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx) return;

        ctx.lineTo(x, y);
        ctx.stroke();
        setHasSignature(true);
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    // Mouse events
    const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
        const pos = getMousePos(e);
        startDrawing(pos.x, pos.y);
    };

    const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
        const pos = getMousePos(e);
        draw(pos.x, pos.y);
    };

    // Touch events
    const handleTouchStart = (e: TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        const pos = getTouchPos(e);
        startDrawing(pos.x, pos.y);
    };

    const handleTouchMove = (e: TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        const pos = getTouchPos(e);
        draw(pos.x, pos.y);
    };

    const handleClear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx || !canvas) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
        onClear?.();
    };

    const handleSave = () => {
        const canvas = canvasRef.current;
        if (!canvas || !hasSignature) return;

        const dataUrl = canvas.toDataURL('image/png');
        onSave(dataUrl);
    };

    return (
        <div className="signature-pad-container">
            <label className="signature-label">Signature du Médecin</label>
            <div className="signature-canvas-wrapper" ref={containerRef}>
                <canvas
                    ref={canvasRef}
                    width={width}
                    height={height}
                    className="signature-canvas"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={stopDrawing}
                />
                {!hasSignature && (
                    <div className="signature-placeholder">
                        Dessinez votre signature ici
                    </div>
                )}
            </div>
            <div className="signature-actions">
                <button
                    type="button"
                    className="signature-btn clear"
                    onClick={handleClear}
                >
                    Effacer
                </button>
                <button
                    type="button"
                    className="signature-btn save"
                    onClick={handleSave}
                    disabled={!hasSignature}
                >
                    Valider Signature
                </button>
            </div>
        </div>
    );
};
