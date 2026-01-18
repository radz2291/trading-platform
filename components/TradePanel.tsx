
import React, { useState } from 'react';
import { MetadataItem } from './ui/DataDisplay';
import { formatCurrency } from '../services/mockData';

interface TradePanelProps {
  onTrade: (params: { type: 'BUY' | 'SELL', price: number, sl?: number, tp?: number }) => void;
  currentPrice: number;
  balance: number;
}

const TradePanel: React.FC<TradePanelProps> = ({ onTrade, currentPrice, balance }) => {
  const [sl, setSl] = useState<string>('');
  const [tp, setTp] = useState<string>('');

  const inputClass = "bg-[#141414] border border-white/10 rounded px-2 py-0.5 text-[11px] font-normal text-right focus:outline-none focus:border-[#C1B4FF]/50 w-full placeholder:text-white/20 text-white";

  return (
    <div className="flex flex-col">
      <MetadataItem label="Market price" value={formatCurrency(currentPrice).replace('$', '$ ')} />
      <MetadataItem label="Available balance" value={formatCurrency(balance)} />

      <div className="py-2 flex flex-col gap-0.5 border-t border-white/5 mt-2 bg-white/[0.01]">
        <MetadataItem
          label="Stop loss"
          value={
            <input
              type="number"
              placeholder="0.00"
              value={sl}
              onChange={(e) => setSl(e.target.value)}
              className={inputClass}
            />
          }
        />
        <MetadataItem
          label="Take profit"
          value={
            <input
              type="number"
              placeholder="0.00"
              value={tp}
              onChange={(e) => setTp(e.target.value)}
              className={inputClass}
            />
          }
        />
      </div>

      <div className="px-5 py-6 flex flex-col gap-2">
        <button
          onClick={() => onTrade({ type: 'BUY', price: currentPrice, sl: sl ? parseFloat(sl) : undefined, tp: tp ? parseFloat(tp) : undefined })}
          className="w-full py-2 bg-white/5 hover:bg-[#C1B4FF] hover:text-black transition-all rounded text-[11px] font-normal border border-white/10 text-white/90"
        >
          Execute entry
        </button>
      </div>
    </div>
  );
};

export default TradePanel;
