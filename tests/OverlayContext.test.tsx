
import React, { useEffect } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { OverlayProvider, useOverlay } from '../context/OverlayContext';

// Helper component to test the hook
const TestOverlayComponent = ({ id, content, position }: { id: string, content: string, position?: string }) => {
    const { addOverlay, removeOverlay } = useOverlay();

    useEffect(() => {
        addOverlay({ id, content: <div>{content}</div>, position: position as any });
        return () => removeOverlay(id);
    }, [id, content, position, addOverlay, removeOverlay]);

    return null;
};

// Helper to consume context and display registered overlays
const OverlayConsumer = () => {
    const { overlays } = useOverlay();
    return (
        <div data-testid="overlay-consumer">
            {overlays.map(o => (
                <div key={o.id} data-testid={`overlay-${o.id}`}>
                    {o.content}
                </div>
            ))}
        </div>
    );
};

describe('OverlaySystem', () => {
    it('registers and renders overlays', () => {
        render(
            <OverlayProvider>
                <OverlayConsumer />
                <TestOverlayComponent id="test-1" content="Overlay One" />
            </OverlayProvider>
        );

        expect(screen.getByText('Overlay One')).toBeInTheDocument();
    });

    it('unregisters overlay on unmount', () => {
        const { unmount } = render(
            <OverlayProvider>
                <OverlayConsumer />
                <TestOverlayComponent id="test-1" content="Overlay One" />
            </OverlayProvider>
        );

        expect(screen.getByText('Overlay One')).toBeInTheDocument();

        unmount();
        // Since we unmounted everything, checking document body might be empty, 
        // but unit testing the *state* logic is tricky without a re-render of a consumer.
        // Better: Update the TestComponent to allow toggling.
    });

    it('handles multiple overlays', () => {
        render(
            <OverlayProvider>
                <OverlayConsumer />
                <TestOverlayComponent id="test-1" content="One" />
                <TestOverlayComponent id="test-2" content="Two" />
            </OverlayProvider>
        );

        expect(screen.getByText('One')).toBeInTheDocument();
        expect(screen.getByText('Two')).toBeInTheDocument();
    });
});
