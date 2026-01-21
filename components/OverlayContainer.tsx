
import React from 'react';
import { useOverlay, OverlayItem, OverlayPosition } from '../context/OverlayContext';

export const OverlayContainer: React.FC = () => {
    const { overlays } = useOverlay();

    // Group overlays by position
    const grouped = overlays.reduce((acc, overlay) => {
        const pos = overlay.position || 'top-left'; // Default to top-left as requested
        if (!acc[pos]) acc[pos] = [];
        acc[pos].push(overlay);
        return acc;
    }, {} as Record<OverlayPosition, OverlayItem[]>);

    const renderGroup = (pos: OverlayPosition, items: OverlayItem[]) => {
        if (!items || items.length === 0) return null;

        let positionClass = '';
        switch (pos) {
            case 'top-left': positionClass = 'top-4 left-4 items-start'; break;
            case 'top-right': positionClass = 'top-4 right-4 items-end'; break;
            case 'top-center': positionClass = 'top-4 left-1/2 -translate-x-1/2 items-center'; break;
            case 'bottom-left': positionClass = 'bottom-4 left-4 items-start'; break;
            case 'bottom-right': positionClass = 'bottom-4 right-4 items-end'; break;
            case 'center': positionClass = 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 items-center'; break;
        }

        return (
            <div
                key={pos}
                data-testid={`overlay-container-${pos}`}
                className={`absolute flex flex-col gap-2 pointer-events-none z-40 ${positionClass}`}
            >
                {items.map(item => (
                    <div key={item.id} className="pointer-events-auto">
                        {item.content}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <>
            {(Object.keys(grouped) as OverlayPosition[]).map(pos => renderGroup(pos, grouped[pos]))}
        </>
    );
};
