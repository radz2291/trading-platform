
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { loadWidgetPosition, saveWidgetPosition } from '../services/SettingsService';

export interface ChartWidgetProps {
    id: string;
    children: React.ReactNode;
    initialPos?: { x: number; y: number } | 'left-center' | 'top-center' | 'bottom-center';
}

export const ChartWidget: React.FC<ChartWidgetProps> = ({ children, id, initialPos }) => {
    // 1. Position State
    const [pos, setPos] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    // 2. Resolve Initial Position
    const isInitialized = useRef(false);
    useEffect(() => {
        if (isInitialized.current) return;

        // Try to load persisted position first
        const savedPos = loadWidgetPosition(id);
        if (savedPos) {
            setPos(savedPos);
            isInitialized.current = true;
            return;
        }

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
            } else if (initialPos === 'bottom-center') {
                x = window.innerWidth / 2 - 150; // Approx center
                y = window.innerHeight - 100; // Bottom with padding
            }
        }

        setPos({ x, y });
        isInitialized.current = true;
    }, [initialPos, id]);

    // 3. Drag Logic
    const dragStartPos = useRef({ x: 0, y: 0 });
    const widgetRef = useRef<HTMLDivElement>(null);

    const handleStartDrag = (e: React.MouseEvent | React.TouchEvent) => {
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

        const padding = 10;
        const width = widgetRef.current?.offsetWidth || 100;
        const height = widgetRef.current?.offsetHeight || 100;

        nextX = Math.max(padding, Math.min(nextX, window.innerWidth - width - padding));
        nextY = Math.max(padding, Math.min(nextY, window.innerHeight - height - padding));

        setPos({ x: nextX, y: nextY });
    }, [isDragging]);

    const handleEndDrag = useCallback(() => {
        setIsDragging(false);
        // Persist position on drag end
        // We use the 'pos' from state? No, 'pos' inside this callback might be stale closure if we don't depend on it.
        // Actually, handleDrag updates 'pos'. But handleEndDrag doesn't know the final 'pos' unless we track it or use a ref.
        // Wait, 'pos' is state. We need to save the *latest* pos.
        // Best way: use a ref to track current pos specifically for saving, OR just trust that setPos has updated it?
        // Actually, the cleanest way is often to save inside an effect that triggers on dragging stop, OR update the persistence in handleDrag (too frequent).
        // Let's use a ref `currentPosRef` that updates in handleDrag, then save that.
    }, []);

    // Ref to track latest position for saving without closure staleness
    const currentPosRef = useRef(pos);
    useEffect(() => { currentPosRef.current = pos; }, [pos]);

    const handleEndDragWithSave = useCallback(() => {
        setIsDragging(false);
        saveWidgetPosition(id, currentPosRef.current);
    }, [id]);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleDrag);
            window.addEventListener('mouseup', handleEndDragWithSave);
            window.addEventListener('touchmove', handleDrag);
            window.addEventListener('touchend', handleEndDragWithSave);
        } else {
            window.removeEventListener('mousemove', handleDrag);
            window.removeEventListener('mouseup', handleEndDragWithSave);
            window.removeEventListener('touchmove', handleDrag);
            window.removeEventListener('touchend', handleEndDragWithSave);
        }
        return () => {
            window.removeEventListener('mousemove', handleDrag);
            window.removeEventListener('mouseup', handleEndDragWithSave);
            window.removeEventListener('touchmove', handleDrag);
            window.removeEventListener('touchend', handleEndDragWithSave);
        };
    }, [isDragging, handleDrag, handleEndDragWithSave]);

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
