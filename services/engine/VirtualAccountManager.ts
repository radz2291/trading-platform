
import { PortfolioEngine } from './PortfolioEngine';

import { PortfolioState } from './PortfolioEngine';

export interface AccountProfile {
    id: string;
    name: string;
    currency: string;
    balance: number;
    equity: number;
    leverage: number;
    settings: {
        riskPerTrade?: number;
    };
    portfolioState?: PortfolioState;
}

export class VirtualAccountManager {
    private accounts: AccountProfile[] = [];
    private activeAccountId: string | null = null;

    constructor() {
        // Initialize with default account if empty (Layer 3 logic)
        this.createAccount({
            name: 'Default Account',
            currency: 'USD',
            balance: 10000,
            leverage: 100,
            settings: {}
        });
    }

    createAccount(profile: Omit<AccountProfile, 'id' | 'equity' | 'portfolioState'>): AccountProfile {
        const newAccount: AccountProfile = {
            id: crypto.randomUUID(),
            equity: profile.balance, // Initial equity = balance
            name: profile.name,
            currency: profile.currency,
            balance: profile.balance,
            leverage: profile.leverage,
            settings: profile.settings,
            portfolioState: {
                balance: profile.balance,
                equity: profile.balance,
                positions: []
            }
        };
        this.accounts.push(newAccount);

        if (!this.activeAccountId) {
            this.activeAccountId = newAccount.id;
        }

        return newAccount;
    }

    getAccounts(): AccountProfile[] {
        return [...this.accounts];
    }

    getActiveAccount(): AccountProfile | null {
        return this.accounts.find(a => a.id === this.activeAccountId) || null;
    }

    switchAccount(id: string): void {
        const account = this.accounts.find(a => a.id === id);
        if (account) {
            this.activeAccountId = id;
            console.log(`[VirtualAccountManager] Switched to account: ${account.name} (${id})`);
        } else {
            console.warn(`[VirtualAccountManager] Attempted to switch to invalid account: ${id}`);
        }
    }

    updateAccountBalance(id: string, newBalance: number): void {
        const account = this.accounts.find(a => a.id === id);
        if (account) {
            account.balance = newBalance;
            // Simplified equity logic for now - typically equity updates with price ticks
            account.equity = newBalance;
        }
    }

    updatePortfolioState(id: string, state: PortfolioState): void {
        const account = this.accounts.find(a => a.id === id);
        if (account) {
            account.portfolioState = state;
            account.balance = state.balance;
            account.equity = state.equity;
        }
    }

    getAccountState(id: string): PortfolioState | undefined {
        return this.accounts.find(a => a.id === id)?.portfolioState;
    }

    // Methods to be implemented in Layer 3
}
