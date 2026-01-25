
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChartWidget } from '../components/ChartWidget';

describe('ChartWidget', () => {
    it('renders children content', () => {
        render(
            <ChartWidget id="test-widget">
                <div data-testid="widget-content">Widget Content</div>
            </ChartWidget>
        );

        expect(screen.getByTestId('widget-content')).toBeInTheDocument();
        expect(screen.getByText('Widget Content')).toBeInTheDocument();
    });

    it('applies initial position coordinates', () => {
        render(
            <ChartWidget id="pos-widget" initialPos={{ x: 100, y: 200 }}>
                <div>Content</div>
            </ChartWidget>
        );

        const widget = screen.getByTestId('widget-pos-widget');
        expect(widget).toHaveStyle({
            position: 'absolute',
            left: '100px',
            top: '200px'
        });
    });

    it('applies docking classes for preset positions', () => {
        render(
            <ChartWidget id="dock-widget" initialPos="left-center">
                <div>Content</div>
            </ChartWidget>
        );

        const widget = screen.getByTestId('widget-dock-widget');
        // We expect it to be centered vertically on the left
        // implementation: y = innerHeight / 2 - 150. JSDOM default innerHeight = 768.
        // 768 / 2 - 150 = 234.
        expect(widget).toHaveStyle({
            position: 'absolute',
            left: '20px',
            top: '234px'
        });
        // Note: transform -translate-y-1/2 is usually handled by class, but jsdom check style might not catch Tailwind classes easily.
        // We can check for class presence if we use classes, or style if we use inline styles.
        // Let's assume we implement it with inline styles for now for simplicity, or we check class.
        // For TDD, let's verify style first as it is more explicit in test.
    });
});
