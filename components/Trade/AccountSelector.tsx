import React from 'react';
import { useVirtualAccounts } from '../../context';

export const AccountSelector: React.FC = () => {
    const { accounts, activeAccount, switchAccount } = useVirtualAccounts();

    return (
        <div className="p-4 border-b border-white/5">
            <select
                className="bg-white/5 border border-white/10 rounded p-2 text-sm text-white w-full outline-none focus:border-accent"
                value={activeAccount?.id || ''}
                onChange={(e) => switchAccount(e.target.value ?? '')}
            >
                {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                        {acc.name} - ${acc.balance.toLocaleString()}
                    </option>
                ))}
            </select>
        </div>
    );
};
