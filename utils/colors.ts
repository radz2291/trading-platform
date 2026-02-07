/**
 * Utility functions for color manipulation
 */

export interface RgbaColor {
    r: number;
    g: number;
    b: number;
    a: number;
}

export const hexToRgba = (hex: string, alpha: number = 1): RgbaColor => {
    let r = 0, g = 0, b = 0;

    // Handle short hex #123
    if (hex.length === 4) {
        r = parseInt(hex[1] + hex[1], 16);
        g = parseInt(hex[2] + hex[2], 16);
        b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length === 7) {
        r = parseInt(hex.slice(1, 3), 16);
        g = parseInt(hex.slice(3, 5), 16);
        b = parseInt(hex.slice(5, 7), 16);
    }

    return { r, g, b, a: alpha };
};

export const rgbaToHex = (r: number, g: number, b: number, a: number = 1): string => {
    // If fully opaque, return simple hex
    // Note: Lightweight charts supports rgba strings 'rgba(r, g, b, a)'
    // checking if we need to return hex or style string.
    // For internal storage we might want object or string.
    // Let's return standard CSS rgba string for now as it's most compatible with LWC v4+
    return `rgba(${r}, ${g}, ${b}, ${a})`;
};

export const parseColor = (input: string): RgbaColor => {
    if (input.startsWith('#')) {
        return hexToRgba(input);
    }

    if (input.startsWith('rgba')) {
        const parts = input.match(/[\d.]+/g);
        if (parts && parts.length >= 4) {
            return {
                r: parseFloat(parts[0]),
                g: parseFloat(parts[1]),
                b: parseFloat(parts[2]),
                a: parseFloat(parts[3])
            };
        }
    }

    if (input.startsWith('rgb')) {
        const parts = input.match(/[\d.]+/g);
        if (parts && parts.length >= 3) {
            return {
                r: parseFloat(parts[0]),
                g: parseFloat(parts[1]),
                b: parseFloat(parts[2]),
                a: 1
            };
        }
    }

    // Fallback
    return { r: 41, g: 98, b: 255, a: 1 }; // #2962FF
};

export const rgbaToString = (color: RgbaColor): string => {
    return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
};
