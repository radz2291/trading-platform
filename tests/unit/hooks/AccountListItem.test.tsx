import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AccountListItem } from '../../../components/Trade/AccountSelector/AccountListItem';

describe('AccountListItem', () => {
    const mockAccount = {
        id: 1,
        name: 'TEST SESSION',
        data: { balance: 105000, initialBalance: 100000 }
    };

    it('should render account name in uppercase', () => {
        render(<AccountListItem account={mockAccount as any} isActive={false} onSelect={() => { }} />);
        expect(screen.getByText('TEST SESSION')).toBeDefined();
    });

    it('should render balance with currency formatting', () => {
        render(<AccountListItem account={mockAccount as any} isActive={false} onSelect={() => { }} />);
        expect(screen.getByText('$105,000.00')).toBeDefined();
    });

    it('should apply active styles when isActive is true', () => {
        const { container } = render(<AccountListItem account={mockAccount as any} isActive={true} onSelect={() => { }} />);
        const nameElement = screen.getByText('TEST SESSION');
        expect(nameElement.className).toContain('text-white');
    });

    it('should call onSelect when clicked', () => {
        const onSelect = vi.fn();
        render(<AccountListItem account={mockAccount as any} isActive={false} onSelect={onSelect} />);

        fireEvent.click(screen.getByText('TEST SESSION'));
        expect(onSelect).toHaveBeenCalledWith(1);
    });

    it('should apply green color for positive balance', () => {
        render(<AccountListItem account={mockAccount as any} isActive={false} onSelect={() => { }} />);
        const balanceElement = screen.getByText('$105,000.00');
        expect(balanceElement.className).toContain('text-emerald-400');
    });

    it('should apply red color for negative balance', () => {
        const negativeAccount = { ...mockAccount, data: { ...mockAccount.data, balance: -50 } };
        render(<AccountListItem account={negativeAccount as any} isActive={false} onSelect={() => { }} />);
        const balanceElement = screen.getByText('$-50.00');
        expect(balanceElement.className).toContain('text-red-400');
    });
});
