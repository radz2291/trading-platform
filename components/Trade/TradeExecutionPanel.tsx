
import React from 'react';
import { AccountSelector } from './AccountSelector';
import { OrderTicket } from './OrderTicket';
import { PortfolioMonitor } from './PortfolioMonitor';

import { SidebarSection } from '../ui/DataDisplay';

export const TradeExecutionPanel: React.FC = () => {
    return (
        <div className="flex flex-col h-full bg-surface mica text-white overflow-hidden py-4 gap-6">
            <SidebarSection title="Account" hideBorder>
                <AccountSelector />
            </SidebarSection>

            <SidebarSection title="Order Ticket" hideBorder>
                <OrderTicket />
            </SidebarSection>

            <SidebarSection title="Portfolio" hideBorder>
                <PortfolioMonitor />
            </SidebarSection>
        </div>
    );
};
