
import React from 'react';
import { useScanner } from '../../context/ScannerContext';

export const ScannerDashboard: React.FC = () => {
    const { results, clearResults, startScanner, stopScanner } = useScanner();

    return (
        <div className="h-full w-full flex flex-col bg-[#0d1117] text-gray-300 p-4 font-mono">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-xl font-bold text-[#2962FF]">Market Scanner</h1>
                <div className="space-x-2">
                    <button onClick={startScanner} className="px-3 py-1 bg-green-600 rounded hover:bg-green-500 text-sm font-bold transition-colors">
                        Start
                    </button>
                    <button onClick={stopScanner} className="px-3 py-1 bg-yellow-600 rounded hover:bg-yellow-500 text-sm font-bold transition-colors">
                        Stop
                    </button>
                    <button onClick={clearResults} className="px-3 py-1 bg-red-600 rounded hover:bg-red-500 text-sm font-bold transition-colors">
                        Clear
                    </button>
                </div>
            </div>

            <div className="flex-1 border border-gray-800 rounded overflow-auto custom-scrollbar">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-800 text-gray-400 sticky top-0 uppercase text-xs tracking-wider">
                        <tr>
                            <th className="p-3">Symbol</th>
                            <th className="p-3">RSI (14)</th>
                            <th className="p-3">Signal</th>
                            <th className="p-3">Time</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {results.length === 0 ? (
                            <tr><td colSpan={4} className="p-8 text-center text-gray-600 italic">No active scans. Click 'Start' to begin.</td></tr>
                        ) : (
                            results.map(r => (
                                <tr key={r.symbol} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 font-bold text-white">{r.symbol}</td>
                                    <td className="p-3 font-mono text-[#4BC0C0]">{r.value}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${r.signal === 'BULLISH' ? 'bg-green-500/20 text-green-400' :
                                                r.signal === 'BEARISH' ? 'bg-red-500/20 text-red-400' :
                                                    'bg-gray-700/50 text-gray-400'
                                            }`}>
                                            {r.signal}
                                        </span>
                                    </td>
                                    <td className="p-3 text-xs text-gray-500 font-mono">{new Date(r.timestamp).toLocaleTimeString()}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
