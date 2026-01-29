
import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualAccountManager } from '../../services/engine/VirtualAccountManager';

describe('VirtualAccountManager', () => {
    let manager: VirtualAccountManager;

    beforeEach(() => {
        manager = new VirtualAccountManager();
    });

    it('should initialize with a default account', () => {
        const accounts = manager.getAccounts();
        expect(accounts.length).toBeGreaterThan(0);
        expect(accounts[0].name).toBe('Default Account');
    });

    it('should create a new account correctly', () => {
        const account = manager.createAccount({
            name: 'Test Account',
            currency: 'EUR',
            balance: 5000,
            leverage: 50,
            settings: {}
        });

        expect(account.id).toBeDefined();
        expect(account.balance).toBe(5000);
        expect(account.equity).toBe(5000); // Initial equity check

        const allAccounts = manager.getAccounts();
        expect(allAccounts).toContainEqual(account);
    });

    it('should switch active account', () => {
        const acc1 = manager.createAccount({ name: 'A1', balance: 100, currency: 'USD', leverage: 1, settings: {} });
        const acc2 = manager.createAccount({ name: 'A2', balance: 200, currency: 'USD', leverage: 1, settings: {} });

        manager.switchAccount(acc2.id);
        expect(manager.getActiveAccount()?.id).toBe(acc2.id);

        manager.switchAccount(acc1.id);
        expect(manager.getActiveAccount()?.id).toBe(acc1.id);
    });

    it('should ignore invalid account switch', () => {
        const initialActive = manager.getActiveAccount()?.id;
        manager.switchAccount('invalid-id');
        expect(manager.getActiveAccount()?.id).toBe(initialActive);
    });
});
