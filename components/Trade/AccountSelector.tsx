import React from 'react';
import { useVirtualAccounts } from '../../context';

export const AccountSelector: React.FC = () => {
    const { accounts, activeAccount, switchAccount } = useVirtualAccounts();

    return (
        <div className="px-5">
            <select
                className="bg-black/40 border border-white/10 rounded-sm px-3 py-1.5 text-[11px] text-white/80 w-full outline-none focus:border-[#C1B4FF]/40 cursor-pointer"
                value={activeAccount?.id || ''}
                onChange={(e) => switchAccount(e.target.value ?? '')}
            >
                {accounts.map(acc => (
                    <option key={acc.id} value={acc.id} className="bg-[#1A1A1A]">
                        {acc.name} — ${acc.balance.toLocaleString()}
                    </option>
                ))}
            </select>
        </div>
    );
};
