
import React from 'react';
import { TradingStats } from '../types';
import { formatCurrency } from '../services/mockData';
import { MetadataItem } from './ui/DataDisplay';

interface StatsWidgetProps {
  stats: TradingStats;
}

const StatsWidget: React.FC<StatsWidgetProps> = ({ stats }) => {
  return (
    <div className="flex flex-col">
      <MetadataItem label="Win ratio" value={`${(stats.winRate * 100).toFixed(1)}%`} highlight />
      <MetadataItem label="Profit factor" value={stats.profitFactor.toFixed(2)} />
      <MetadataItem label="Sharpe" value={stats.sharpeRatio.toFixed(2)} />
      <MetadataItem
        label="Drawdown"
        value={`-${stats.maxDrawdown.toFixed(2)}%`}
      />

      <div className="h-2" />

      <div className="border-t border-white/5 py-2 bg-white/[0.01]">
        <MetadataItem label="Total samples" value={stats.totalTrades.toString()} />
        <MetadataItem label="Volume" value={`${(stats.totalTrades * 1.5).toFixed(1)} L`} />
        <MetadataItem
          label="Net P&L"
          value={`${stats.netProfit >= 0 ? '+' : ''}${formatCurrency(stats.netProfit)}`}
        />
      </div>

      <div className="px-5 py-4 opacity-60 hover:opacity-100 transition-opacity">
        <div className="w-full h-[1px] bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-[#C1B4FF]/80" style={{ width: `${stats.winRate * 100}%` }} />
        </div>
        <div className="flex justify-between mt-2 text-[10px] font-normal text-white/50">
          <span>Win bias</span>
          <span>Loss bias</span>
        </div>
      </div>
    </div>
  );
};

export default StatsWidget;
