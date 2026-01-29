
import React from 'react';
import { TradeExecutionPanel } from './TradeExecutionPanel';

export const TradeSidebar: React.FC = () => {
    return (
        <div className="w-[300px] border-l border-white/5 bg-surface/50 backdrop-blur-md flex flex-col z-40 h-full absolute right-0 top-0 bottom-0 shadow-2xl">
            <TradeExecutionPanel />
        </div>
    );
};
