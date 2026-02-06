import React from 'react';
import { Account } from '../../../types';

interface AccountListItemProps {
    account: Account;
    isActive: boolean;
    onSelect: (id: number) => void;
}

export const AccountListItem: React.FC<AccountListItemProps> = ({ account, isActive, onSelect }) => {
    const balance = account.data.balance;
    const pnlColor = balance > 0 ? 'text-emerald-400' : balance < 0 ? 'text-red-400' : 'text-white/40';

    return (
        <div
            onClick={() => account.id && onSelect(account.id)}
            className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors group ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}
        >
            {/* Active Indicator Bar */}
            <div className={`w-0.5 h-6 rounded-full transition-colors ${isActive ? 'bg-indigo-500' : 'bg-transparent'}`} />

            <div className="flex items-baseline justify-between w-full gap-4 overflow-hidden pr-2">
                <span className={`text-[11px] font-bold truncate tracking-tight uppercase ${isActive ? 'text-white' : 'text-white/40 group-hover:text-white/80'}`}>
                    {account.name}
                </span>
                <span className={`text-[10px] font-mono shrink-0 transition-opacity ${pnlColor}`}>
                    ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
            </div>
        </div>
    );
};
