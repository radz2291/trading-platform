
import React from 'react';
import { AccountSelector } from './AccountSelector';
import { OrderTicket } from './OrderTicket';
import { PortfolioMonitor } from './PortfolioMonitor';

export const TradeExecutionPanel: React.FC = () => {
    return (
        <div className="flex flex-col h-full bg-surface mica text-white overflow-hidden">
            <AccountSelector />
            <OrderTicket />
            <PortfolioMonitor />
        </div>
    );
};
