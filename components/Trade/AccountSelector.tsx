import React, { useState, useRef, useEffect } from 'react';
import { useAccount } from '../../context';

export const AccountSelector: React.FC = () => {
    const { accounts, currentAccount, loadAccount, createAccount, deleteAccount } = useAccount();

    // UI State
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<'select' | 'create'>('select');
    const [deleteConfirmationId, setDeleteConfirmationId] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Create Form State
    const [newName, setNewName] = useState('');
    const [initialBalance, setInitialBalance] = useState(100000);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setMode('select'); // Reset mode on close
                setDeleteConfirmationId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSwitch = (id: number) => {
        loadAccount(id);
        setIsOpen(false);
    };

    const handleCreate = async () => {
        if (!newName.trim()) return;
        await createAccount(newName, initialBalance);
        setNewName('');
        setMode('select');
        setIsOpen(false);
    };

    const confirmDelete = async (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        await deleteAccount(id);
        setDeleteConfirmationId(null);
    };

    const cancelDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        setDeleteConfirmationId(null);
    };

    const initiateDelete = (e: React.MouseEvent, id: number | undefined) => {
        e.stopPropagation();
        if (id) {
            setDeleteConfirmationId(id);
        }
    };

    return (
        <div className="px-5 relative" ref={containerRef}>
            {/* Main Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between bg-black/40 border ${isOpen ? 'border-[#C1B4FF] ring-1 ring-[#C1B4FF]/20' : 'border-white/10 hover:border-white/20'} rounded-sm px-3 py-2 text-[11px] text-white transition-all outline-none`}
            >
                <div className="flex flex-col items-start truncate">
                    <span className="font-bold text-white/90 truncate max-w-[180px]">
                        {currentAccount ? currentAccount.name : 'Select Account'}
                    </span>
                    {currentAccount && (
                        <span className="text-[10px] text-white/40 font-mono">
                            ${currentAccount.data.balance.toLocaleString()}
                        </span>
                    )}
                </div>
                <svg className={`w-3 h-3 text-white/40 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Dropdown Panel */}
            {isOpen && (
                <div className="absolute top-full left-5 right-5 mt-1 bg-[#1e222d] border border-white/10 shadow-xl rounded-sm z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100 origin-top">

                    {mode === 'select' ? (
                        <>
                            <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
                                {accounts.map(acc => (
                                    <div
                                        key={acc.id}
                                        onClick={() => handleSwitch(acc.id!)}
                                        className={`group flex items-center justify-between px-3 py-2 cursor-pointer border-l-2 transition-colors ${currentAccount?.id === acc.id
                                            ? 'bg-[#2962ff]/10 border-[#2962ff]'
                                            : 'border-transparent hover:bg-white/5'
                                            }`}
                                    >
                                        <div className="flex flex-col overflow-hidden">
                                            <span className={`text-[11px] font-medium truncate ${currentAccount?.id === acc.id ? 'text-[#2962ff]' : 'text-white/80'}`}>
                                                {acc.name}
                                            </span>
                                            <span className="text-[10px] text-white/30 font-mono">
                                                ${acc.data.balance.toLocaleString()}
                                            </span>
                                        </div>

                                        {/* Actions */}
                                        {currentAccount?.id !== acc.id && (
                                            <div className="flex items-center">
                                                {deleteConfirmationId === acc.id ? (
                                                    <div className="flex items-center gap-1 bg-black/40 rounded p-0.5 animate-in fade-in slide-in-from-right-2 duration-200">
                                                        <button
                                                            onClick={(e) => confirmDelete(e, acc.id!)}
                                                            className="p-1 text-green-400 hover:text-green-300 hover:bg-green-400/10 rounded transition-colors"
                                                            title="Confirm Delete"
                                                        >
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                                                        </button>
                                                        <button
                                                            onClick={cancelDelete}
                                                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded transition-colors"
                                                            title="Cancel"
                                                        >
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={(e) => initiateDelete(e, acc.id)}
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 text-white/20 hover:text-red-500 rounded transition-all"
                                                        title="Delete"
                                                    >
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {accounts.length === 0 && (
                                    <div className="p-3 text-center text-[10px] text-white/30 italic">No accounts found</div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="p-2 border-t border-white/5 bg-black/20">
                                <button
                                    onClick={() => setMode('create')}
                                    className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#2962ff] hover:bg-[#1e53e5] text-white rounded-sm text-[10px] font-bold transition-all"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                                    CREATE NEW ACCOUNT
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="p-3 flex flex-col gap-3 bg-[#1A1A1A]">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-white/50 uppercase tracking-wider">New Account</span>
                                <button onClick={() => setMode('select')} className="text-white/30 hover:text-white transition-colors">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>

                            <div className="flex flex-col gap-2">
                                <div className="space-y-1">
                                    <label className="text-[10px] text-white/40 block">Name</label>
                                    <input
                                        autoFocus
                                        type="text"
                                        value={newName}
                                        onChange={e => setNewName(e.target.value)}
                                        placeholder="Strategy Name"
                                        className="w-full bg-black/40 border border-white/10 rounded-sm px-2 py-1.5 text-[11px] text-white outline-none focus:border-[#2962ff]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-white/40 block">Balance</label>
                                    <input
                                        type="number"
                                        value={initialBalance}
                                        onChange={e => setInitialBalance(Number(e.target.value))}
                                        className="w-full bg-black/40 border border-white/10 rounded-sm px-2 py-1.5 text-[11px] text-white outline-none focus:border-[#2962ff]"
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handleCreate}
                                disabled={!newName.trim()}
                                className="w-full py-1.5 bg-[#2962ff] hover:bg-[#1e53e5] disabled:opacity-50 text-white rounded-sm text-[10px] font-bold transition-all mt-1"
                            >
                                CREATE
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
