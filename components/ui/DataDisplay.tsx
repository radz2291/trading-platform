
import React from 'react';

export const SidebarSection: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean; hideBorder?: boolean }> = ({ title, children, hideBorder }) => (
    <div className={`flex flex-col pb-2 ${hideBorder ? '' : 'border-b border-white/5'}`}>
        <div className="px-5 py-3 flex items-center justify-between cursor-default">
            <h3 className="text-[12px] font-normal text-[#C1B4FF]">
                {title}
            </h3>
        </div>
        <div className="flex flex-col">
            {children}
        </div>
    </div>
);

export const MetadataItem: React.FC<{ label: string; value: React.ReactNode; indent?: boolean; highlight?: boolean }> = ({ label, value, indent, highlight }) => (
    <div className={`flex items-center px-5 py-1.5 group ${indent ? 'pl-9' : ''}`}>
        <span className="text-[11px] font-normal text-white/50 w-32 shrink-0">
            {label}
        </span>
        <div className={`flex-1 text-[11px] font-normal text-right truncate ${highlight ? 'text-[#C1B4FF]' : 'text-white'}`}>
            {value}
        </div>
    </div>
);
