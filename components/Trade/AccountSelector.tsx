import React, { useState, useRef, useEffect } from 'react';
import { useAccount, useEngine } from '../../context';

export const AccountSelector: React.FC = () => {
    const { accounts, currentAccount, loadAccount, createAccount, deleteAccount } = useAccount();

    // UI State
    const [isOpen, setIsOpen] = useState(false);
    const [createStep, setCreateStep] = useState<'none' | 'name' | 'balance'>('none');
    const [isDeleting, setIsDeleting] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Create Form State
    const [newName, setNewName] = useState('');
    const [initialBalance, setInitialBalance] = useState<string>('100000');

    // LIVE BALANCE TRACKING (Active Account Only)
    const { core } = useEngine();
    const [liveBalance, setLiveBalance] = useState<number | null>(null);

    useEffect(() => {
        if (!currentAccount) return;
        setLiveBalance(currentAccount.data.balance);

        const updateLive = () => {
            const state = core.getState();
            setLiveBalance(state.portfolio.balance);
        };

        const unsubscribe = core.subscribe(updateLive);
        return unsubscribe;
    }, [currentAccount, core]);

    // Focus management for sequential creation
    useEffect(() => {
        if (createStep !== 'none') {
            inputRef.current?.focus();
        }
    }, [createStep]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setCreateStep('none');
                setIsDeleting(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSwitch = (id: number) => {
        loadAccount(id);
        setIsOpen(false);
    };

    const handleNameSubmit = () => {
        if (newName.trim()) {
            setCreateStep('balance');
        }
    };

    const handleFinalSubmit = async () => {
        const balanceNum = parseFloat(initialBalance);
        if (!isNaN(balanceNum) && newName.trim()) {
            await createAccount(newName, balanceNum);
            setNewName('');
            setInitialBalance('100000');
            setCreateStep('none');
            setIsOpen(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent, phase: 'name' | 'balance') => {
        if (e.key === 'Enter') {
            if (phase === 'name') handleNameSubmit();
            else handleFinalSubmit();
        }
    };

    const confirmDelete = async () => {
        if (currentAccount?.id) {
            await deleteAccount(currentAccount.id);
            setIsDeleting(false);
        }
    };

    return (
        <div className="relative h-full flex items-center w-full select-none" ref={containerRef}>
            {createStep === 'none' && !isDeleting ? (
                /* SEAMLESS DEFAULT HEADER */
                <div className="flex items-center justify-between w-full h-full group px-5">
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="flex-1 flex items-center gap-2 overflow-hidden text-left hover:opacity-80 transition-opacity"
                    >
                        <span className="text-[13px] font-bold text-white tracking-tight truncate uppercase">
                            {currentAccount?.name || 'SELECT SESSION'}
                        </span>
                        <svg className={`w-3.5 h-3.5 text-white/20 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all ml-2">
                        {currentAccount && (
                            <button
                                onClick={() => setIsDeleting(true)}
                                className="p-1 text-white/20 hover:text-red-500 rounded transition-all"
                                title="Delete Session"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        )}
                        <button
                            onClick={() => setCreateStep('name')}
                            className="p-1 text-white/30 hover:text-white transition-all rounded-sm"
                            title="New Session"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    </div>
                </div>
            ) : isDeleting ? (
                /* SOLID DELETE BAR (FULL WIDTH) */
                <div className="flex items-center w-full h-full px-5 animate-in fade-in duration-200">
                    <div className="flex items-center w-full h-8 bg-black/40 border border-white/10 rounded-sm overflow-hidden border-red-500/20">
                        <div className="px-2.5 text-[9px] font-black text-red-500 uppercase tracking-tighter shrink-0">
                            DELETE?
                        </div>
                        <div className="flex-1 text-[11px] font-bold text-white/40 truncate italic">
                            {currentAccount?.name}
                        </div>
                        <div className="flex items-center h-full pr-1">
                            <button onClick={confirmDelete} className="p-1.5 text-red-500 hover:text-red-400 transition-all">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                            </button>
                            <button onClick={() => setIsDeleting(false)} className="p-1.5 text-white/20 hover:text-white transition-all">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                /* SOLID CREATE BAR (FULL WIDTH) */
                <div className="flex items-center w-full h-full px-5 animate-in fade-in duration-200">
                    <div className="flex-1 flex items-center h-8 bg-black/40 border border-white/10 rounded-sm overflow-hidden focus-within:border-[#C1B4FF]/40 transition-colors">
                        <div className="px-2.5 text-[9px] font-black text-[#C1B4FF] uppercase tracking-tighter shrink-0">
                            {createStep === 'name' ? 'NAME' : 'BAL'}
                        </div>
                        <div className="relative flex-1 flex items-center h-full">
                            {createStep === 'balance' && (
                                <span className="absolute left-2 text-white/20 text-[11px] pointer-events-none">$</span>
                            )}
                            <input
                                ref={inputRef}
                                type={createStep === 'name' ? 'text' : 'number'}
                                value={createStep === 'name' ? newName : initialBalance}
                                onChange={(e) => createStep === 'name' ? setNewName(e.target.value) : setInitialBalance(e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, createStep as 'name' | 'balance')}
                                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                placeholder="..."
                                className={`w-full bg-transparent border-none text-[11px] text-white outline-none px-2 font-medium ${createStep === 'balance' ? 'pl-5 font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none' : ''}`}
                            />
                        </div>
                        <div className="flex items-center h-full pr-1 shrink-0">
                            <button
                                onClick={createStep === 'name' ? handleNameSubmit : handleFinalSubmit}
                                disabled={createStep === 'name' ? !newName.trim() : false}
                                className="p-1.5 text-[#C1B4FF] hover:text-[#C1B4FF]/80 disabled:opacity-20 transition-all"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                            </button>
                            <button
                                onClick={() => createStep === 'name' ? setCreateStep('none') : setCreateStep('name')}
                                className="p-1.5 text-white/20 hover:text-white transition-all"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Selection Dropdown: Industrial Styling & PNL Coloring */}
            {isOpen && (
                <div className="absolute top-[calc(100%+4px)] left-5 right-5 bg-[#0c0c0c] border border-white/10 shadow-[0_15px_50px_rgba(0,0,0,0.9)] rounded-sm z-[100] overflow-hidden">
                    <div className="max-h-[350px] overflow-y-auto custom-scrollbar p-1">
                        {accounts.map(acc => {
                            const balance = acc.data.balance;
                            const pnlColor = balance > 0.01 ? 'text-[#10b981]' /* Green */ : balance < -0.01 ? 'text-[#ef4444]' /* Red */ : 'text-white/40';

                            return (
                                <div
                                    key={acc.id}
                                    onClick={() => handleSwitch(acc.id!)}
                                    className={`group flex items-center px-4 py-2 cursor-pointer rounded-sm mb-0.5 transition-all ${currentAccount?.id === acc.id
                                        ? 'bg-white/5 border-l-2 border-[#C1B4FF]'
                                        : 'hover:bg-white/[0.03] border-l-2 border-transparent'
                                        }`}
                                >
                                    <div className="flex items-baseline justify-between w-full gap-4 overflow-hidden pr-2">
                                        <span className={`text-[11px] font-bold truncate tracking-tight uppercase ${currentAccount?.id === acc.id ? 'text-white' : 'text-white/40 group-hover:text-white/80'}`}>
                                            {acc.name}
                                        </span>
                                        <span className={`text-[10px] font-mono shrink-0 transition-opacity ${pnlColor}`}>
                                            ${(currentAccount?.id === acc.id && liveBalance !== null ? liveBalance : acc.data.balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>

                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
