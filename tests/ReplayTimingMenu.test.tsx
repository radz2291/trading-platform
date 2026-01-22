
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReplayTimingMenu } from '../components/ReplayTimingMenu';
import { ReplayProvider } from '../context/ReplayContext';
import { DataProvider } from '../context/DataContext';

// Mock ReplayContext or just wrap with actual providers
describe('ReplayTimingMenu', () => {
    it('should show menu options when clicked', async () => {
        render(
            <DataProvider>
                <ReplayProvider>
                    <ReplayTimingMenu />
                </ReplayProvider>
            </DataProvider>
        );

        const trigger = screen.getByText(/Random bar/i);
        fireEvent.click(trigger);

        expect(screen.getByText(/Select bar/i)).toBeDefined();
        expect(screen.getByText(/Select date/i)).toBeDefined();
        expect(screen.getByText(/Select the first available date/i)).toBeDefined();
    });
});
