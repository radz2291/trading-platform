
import React from 'react';
import { OrderTicket } from './OrderTicket';
import { PortfolioMonitor } from './PortfolioMonitor';
import { SidebarSection } from '../ui/DataDisplay';

export const TradeExecutionPanel: React.FC = () => {
    return (
        <div className="flex flex-col bg-surface mica text-white py-4 gap-6">


            <SidebarSection title="Order Ticket" hideBorder>
                <OrderTicket />
            </SidebarSection>

            <SidebarSection title="Portfolio" hideBorder>
                <PortfolioMonitor />
            </SidebarSection>
        </div>
    );
};
