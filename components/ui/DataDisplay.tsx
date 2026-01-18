
import React from 'react';

export const SidebarSection: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, children }) => (
    <div className="flex flex-col border-b border-white/5 pb-2">
        <div className="px-5 py-3 flex items-center justify-between group cursor-default">
            <h3 className="text-[11px] font-normal text-[#C1B4FF] group-hover:text-white transition-colors">
                {title}
            </h3>
            <div className="w-1 h-1 rounded-full bg-white/20 group-hover:bg-[#C1B4FF] transition-colors" />
        </div>
        <div className="flex flex-col">
            {children}
        </div>
    </div>
);

export const MetadataItem: React.FC<{ label: string; value: React.ReactNode; indent?: boolean; highlight?: boolean }> = ({ label, value, indent, highlight }) => (
    <div className={`flex items-center px-5 py-1.5 hover:bg-white/[0.04] transition-colors group ${indent ? 'pl-9' : ''}`}>
        <span className="text-[11px] font-normal text-white/50 w-32 shrink-0 group-hover:text-white/80">
            {label}
        </span>
        <div className={`flex-1 text-[11px] font-normal text-right truncate ${highlight ? 'text-[#C1B4FF]' : 'text-white'}`}>
            {value}
        </div>
    </div>
);
