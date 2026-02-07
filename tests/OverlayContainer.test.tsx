
import React, { useEffect } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OverlayContainer } from '../components/OverlayContainer';
import { OverlayProvider, useOverlay, OverlayItem } from '../context/OverlayContext';

// Test component to inject overlays
const Injector = ({ items }: { items: OverlayItem[] }) => {
    const { addOverlay } = useOverlay();
    useEffect(() => {
        items.forEach(i => addOverlay(i));
    }, [items, addOverlay]);
    return null;
};

describe('OverlayContainer', () => {
    it('renders overlays in top-left position by default', () => {
        render(
            <OverlayProvider>
                <OverlayContainer />
                <Injector items={[
                    { id: '1', content: <div data-testid="item-1">Item 1</div> },
                    { id: '2', content: <div data-testid="item-2">Item 2</div> }
                ]} />
            </OverlayProvider>
        );

        const container = screen.getByTestId('overlay-container-top-left');
        expect(container).toBeInTheDocument();
        expect(screen.getByTestId('item-1')).toBeInTheDocument();
        expect(screen.getByTestId('item-2')).toBeInTheDocument();

        // Verify stacking structure (flex-col)
        expect(container).toHaveClass('flex-col');
    });

    it('renders overlays in specified positions', () => {
        render(
            <OverlayProvider>
                <OverlayContainer />
                <Injector items={[
                    { id: '3', content: <div>Top Right</div>, position: 'top-right' }
                ]} />
            </OverlayProvider>
        );

        const container = screen.getByTestId('overlay-container-top-right');
        expect(container).toBeInTheDocument();
        expect(screen.getByText('Top Right')).toBeInTheDocument();
    });
});
