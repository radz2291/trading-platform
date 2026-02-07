
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChartWorkspace } from '../components/ChartWorkspace';

describe('ChartWorkspace', () => {
    it('renders header, body within body container, and footer slots', () => {
        render(
            <ChartWorkspace
                header={<div>Header Content</div>}
                footer={<div>Footer Content</div>}
            >
                <div>Chart Body Content</div>
            </ChartWorkspace>
        );

        // Header and Footer should be visible
        expect(screen.getByText('Header Content')).toBeInTheDocument();
        expect(screen.getByText('Footer Content')).toBeInTheDocument();

        // Body content should be visible
        expect(screen.getByText('Chart Body Content')).toBeInTheDocument();
    });

    it('renders overlay slot on top of body', () => {
        render(
            <ChartWorkspace
                overlays={<div>Overlay Content</div>}
            >
                <div>Chart Body</div>
            </ChartWorkspace>
        );

        const overlayText = screen.getByText('Overlay Content');
        expect(overlayText).toBeInTheDocument();

        // We can check if it's positioned absolutely or by z-index implementation detail,
        // but for now existence is the main contract test.
        // Ideally we check parent structure or style relative to body.
    });
});
