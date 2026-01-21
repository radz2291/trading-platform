
import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

export type OverlayPosition = 'top-left' | 'top-right' | 'top-center' | 'center' | 'bottom-left' | 'bottom-right';

export interface OverlayItem {
    id: string;
    content: React.ReactNode;
    position?: OverlayPosition;
}

interface OverlayContextType {
    overlays: OverlayItem[];
    addOverlay: (overlay: OverlayItem) => void;
    removeOverlay: (id: string) => void;
}

const OverlayContext = createContext<OverlayContextType | undefined>(undefined);

export const OverlayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [overlays, setOverlays] = useState<OverlayItem[]>([]);

    const addOverlay = useCallback((overlay: OverlayItem) => {
        setOverlays(prev => {
            const exists = prev.find(o => o.id === overlay.id);
            if (exists) {
                // Update existing
                return prev.map(o => o.id === overlay.id ? overlay : o);
            }
            return [...prev, overlay];
        });
    }, []);

    const removeOverlay = useCallback((id: string) => {
        setOverlays(prev => prev.filter(o => o.id !== id));
    }, []);

    const value = useMemo(() => ({ overlays, addOverlay, removeOverlay }), [overlays, addOverlay, removeOverlay]);

    return (
        <OverlayContext.Provider value={value}>
            {children}
        </OverlayContext.Provider>
    );
};

export const useOverlay = () => {
    const context = useContext(OverlayContext);
    if (!context) {
        throw new Error('useOverlay must be used within an OverlayProvider');
    }
    return context;
};
