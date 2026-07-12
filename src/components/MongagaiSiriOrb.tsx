import React from 'react';
import './MongagaiSiriOrb.css';

const SIZE_THRESHOLD_SMALL = 50;
const SIZE_THRESHOLD_TINY = 30;
const SIZE_THRESHOLD_MEDIUM = 100;
const BLUR_MULTIPLIER_SMALL = 0.008;
const BLUR_MIN_SMALL = 1;
const BLUR_MULTIPLIER_LARGE = 0.015;
const BLUR_MIN_LARGE = 4;
const CONTRAST_MULTIPLIER_SMALL = 0.004;
const CONTRAST_MIN_SMALL = 1.2;
const CONTRAST_MULTIPLIER_LARGE = 0.008;
const CONTRAST_MIN_LARGE = 1.5;
const DOT_SIZE_MULTIPLIER_SMALL = 0.004;
const DOT_SIZE_MIN_SMALL = 0.05;
const DOT_SIZE_MULTIPLIER_LARGE = 0.008;
const DOT_SIZE_MIN_LARGE = 0.1;
const SHADOW_MULTIPLIER_SMALL = 0.004;
const SHADOW_MIN_SMALL = 0.5;
const SHADOW_MULTIPLIER_LARGE = 0.008;
const SHADOW_MIN_LARGE = 2;
const MASK_RADIUS_TINY = "0%";
const MASK_RADIUS_SMALL = "5%";
const MASK_RADIUS_MEDIUM = "15%";
const MASK_RADIUS_LARGE = "25%";
const CONTRAST_TINY = 1.1;
const CONTRAST_MULTIPLIER_FINAL = 1.2;
const CONTRAST_MIN_FINAL = 1.3;

export interface SiriOrbProps {
    size?: string;
    className?: string;
    colors?: {
        bg?: string;
        c1?: string;
        c2?: string;
        c3?: string;
    };
    animationDuration?: number;
}

export const SiriOrb: React.FC<SiriOrbProps> = ({
    size = "192px",
    className = "",
    colors,
    animationDuration = 20,
}) => {
    const defaultColors = {
        bg: "transparent",
        c1: "#1e40af", // Deep Blue
        c2: "#2563eb", // Royal Blue
        c3: "#60a5fa", // Soft Blue
    };

    const finalColors = { ...defaultColors, ...colors };

    // Extract numeric value from size for calculations
    const sizeValue = Number.parseInt(size.replace("px", ""), 10);

    // Responsive calculations based on size
    const blurAmount =
        sizeValue < SIZE_THRESHOLD_SMALL
            ? Math.max(sizeValue * BLUR_MULTIPLIER_SMALL, BLUR_MIN_SMALL) 
            : Math.max(sizeValue * BLUR_MULTIPLIER_LARGE, BLUR_MIN_LARGE);

    const contrastAmount =
        sizeValue < SIZE_THRESHOLD_SMALL
            ? Math.max(sizeValue * CONTRAST_MULTIPLIER_SMALL, CONTRAST_MIN_SMALL) 
            : Math.max(sizeValue * CONTRAST_MULTIPLIER_LARGE, CONTRAST_MIN_LARGE);

    const dotSize =
        sizeValue < SIZE_THRESHOLD_SMALL
            ? Math.max(sizeValue * DOT_SIZE_MULTIPLIER_SMALL, DOT_SIZE_MIN_SMALL) 
            : Math.max(sizeValue * DOT_SIZE_MULTIPLIER_LARGE, DOT_SIZE_MIN_LARGE);

    const shadowSpread =
        sizeValue < SIZE_THRESHOLD_SMALL
            ? Math.max(sizeValue * SHADOW_MULTIPLIER_SMALL, SHADOW_MIN_SMALL) 
            : Math.max(sizeValue * SHADOW_MULTIPLIER_LARGE, SHADOW_MIN_LARGE);

    const getMaskRadius = (value: number) => {
        if (value < SIZE_THRESHOLD_TINY) return MASK_RADIUS_TINY;
        if (value < SIZE_THRESHOLD_SMALL) return MASK_RADIUS_SMALL;
        if (value < SIZE_THRESHOLD_MEDIUM) return MASK_RADIUS_MEDIUM;
        return MASK_RADIUS_LARGE;
    };

    const maskRadius = getMaskRadius(sizeValue);

    const getFinalContrast = (value: number) => {
        if (value < SIZE_THRESHOLD_TINY) return CONTRAST_TINY;
        if (value < SIZE_THRESHOLD_SMALL) {
            return Math.max(
                contrastAmount * CONTRAST_MULTIPLIER_FINAL,
                CONTRAST_MIN_FINAL
            ); 
        }
        return contrastAmount;
    };

    const finalContrast = getFinalContrast(sizeValue);

    return (
        <div
            className={`siri-orb ${className}`.trim()}
            style={
                {
                    width: size,
                    height: size,
                    "--bg": finalColors.bg,
                    "--c1": finalColors.c1,
                    "--c2": finalColors.c2,
                    "--c3": finalColors.c3,
                    "--animation-duration": `${animationDuration}s`,
                    "--blur-amount": `${blurAmount}px`,
                    "--contrast-amount": finalContrast,
                    "--dot-size": `${dotSize}px`,
                    "--shadow-spread": `${shadowSpread}px`,
                    "--mask-radius": maskRadius,
                } as React.CSSProperties
            }
        >
            <style>{`
        @property /* scoped orb */ --angle {
          syntax: "<angle>";
          inherits: false;
          initial-value: 0deg;
        }
      `}</style>
        </div>
    );
};
