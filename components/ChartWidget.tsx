
import React, { useState, useRef, useCallback, useEffect } from 'react';

export interface ChartWidgetProps {
    id: string;
    children: React.ReactNode;
    initialPos?: { x: number; y: number } | 'left-center' | 'top-center';
}

export const ChartWidget: React.FC<ChartWidgetProps> = ({ children, id, initialPos }) => {
    // 1. Position State
    const [pos, setPos] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    // 2. Resolve Initial Position once on mount (or if layout changes significantly)
    const isInitialized = useRef(false);
    useEffect(() => {
        if (isInitialized.current) return;

        let x = 20;
        let y = 20;

        if (initialPos) {
            if (typeof initialPos === 'object') {
                x = initialPos.x;
                y = initialPos.y;
            } else if (initialPos === 'left-center') {
                x = 20;
                y = window.innerHeight / 2 - 150; // Approx center
            } else if (initialPos === 'top-center') {
                x = window.innerWidth / 2 - 150; // Approx center
                y = 20;
            }
        }

        setPos({ x, y });
        isInitialized.current = true;
    }, [initialPos]);

    // 3. Drag Logic
    const dragStartPos = useRef({ x: 0, y: 0 });
    const widgetRef = useRef<HTMLDivElement>(null);

    const handleStartDrag = (e: React.MouseEvent | React.TouchEvent) => {
        // Only allow dragging from direct children? 
        // Or assume the child has a "handle" class? 
        // For now, let's make the whole widget draggable if user grabs it, 
        // BUT we need to prevent drag when clicking buttons.
        // Better strategy: The child component should have a "cursor-move" area.
        // But since we want "Universal Window Management", the Container should handle it.
        // Let's rely on event bubbling -> if target is a button, don't drag.

        const target = e.target as HTMLElement;
        if (target.tagName === 'BUTTON' || target.closest('button')) return;

        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        dragStartPos.current = {
            x: clientX - pos.x,
            y: clientY - pos.y
        };
        setIsDragging(true);
    };

    const handleDrag = useCallback((e: MouseEvent | TouchEvent) => {
        if (!isDragging) return;

        const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
        const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;

        let nextX = clientX - dragStartPos.current.x;
        let nextY = clientY - dragStartPos.current.y;

        // Bounds (keep somewhat on screen)
        const padding = 10;
        const width = widgetRef.current?.offsetWidth || 100;
        const height = widgetRef.current?.offsetHeight || 100;

        // Simple Viewport Bounding
        nextX = Math.max(padding, Math.min(nextX, window.innerWidth - width - padding));
        nextY = Math.max(padding, Math.min(nextY, window.innerHeight - height - padding));

        setPos({ x: nextX, y: nextY });
    }, [isDragging]);

    const handleEndDrag = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleDrag);
            window.addEventListener('mouseup', handleEndDrag);
            window.addEventListener('touchmove', handleDrag);
            window.addEventListener('touchend', handleEndDrag);
        } else {
            window.removeEventListener('mousemove', handleDrag);
            window.removeEventListener('mouseup', handleEndDrag);
            window.removeEventListener('touchmove', handleDrag);
            window.removeEventListener('touchend', handleEndDrag);
        }
        return () => {
            window.removeEventListener('mousemove', handleDrag);
            window.removeEventListener('mouseup', handleEndDrag);
            window.removeEventListener('touchmove', handleDrag);
            window.removeEventListener('touchend', handleEndDrag);
        };
    }, [isDragging, handleDrag, handleEndDrag]);

    // 4. Responsive Auto-Dock (Simple)
    useEffect(() => {
        const handleResize = () => {
            // Re-center if it was centered? 
            // For now, just ensure it's not off-screen
            setPos(p => ({
                x: Math.min(p.x, window.innerWidth - 100),
                y: Math.min(p.y, window.innerHeight - 100)
            }));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <div
            ref={widgetRef}
            data-testid={`widget-${id}`}
            style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                zIndex: 50, // Ensure it's above chart
                touchAction: 'none' // Prevent scroll on mobile drag
            }}
            className={`transition-shadow ${isDragging ? 'shadow-2xl scale-105' : ''}`}
            onMouseDown={handleStartDrag}
            onTouchStart={handleStartDrag}
        >
            {children}
        </div>
    );
};
