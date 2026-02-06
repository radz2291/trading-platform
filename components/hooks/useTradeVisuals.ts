import React, { useEffect, useCallback, useRef } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import type { TradingEngineCore } from '../../services/engine/TradingEngineCore';

interface UseTradeVisualsParams {
    core: TradingEngineCore;
    chartRef: React.MutableRefObject<IChartApi | null>;
    seriesRef: React.MutableRefObject<ISeriesApi<"Candlestick"> | null>;
    canvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
    chartContainerRef: React.MutableRefObject<HTMLElement | null>;
    symbol: string;
}

export const useTradeVisuals = ({
    core,
    chartRef,
    seriesRef,
    canvasRef,
    chartContainerRef,
    symbol
}: UseTradeVisualsParams) => {
    // Retained Mode: Track created price lines
    const priceLinesMap = useRef<Map<string, any>>(new Map()); // Key -> IPriceLine

    useEffect(() => {
        // Since we are using refs, we might need a way to know when they are ready.
        // However, in the parent component structure, the chart is initialized in a useEffect.
        // If we want this hook to run AFTER that, we might rely on 'core' updates or we need a signal.
        // But usually, the pattern here implies we might need to poll or rely on parent re-rendering.
        // Given existing architecture (Passive View), specific triggers like 'symbol' change might effectively wait?
        // No.
        // A common pattern with Lightweight Charts in React is to have a "isReady" state.

        const checkReady = () => chartRef.current && seriesRef.current && canvasRef.current && chartContainerRef.current;

        if (!checkReady() || !core || !symbol) return; // Early exit if not ready. Dependencies will trigger retry? No.

        // Critical: We depend on 'symbol' which changes. When symbol changes, usually chart is preserved but cleared?
        // Actually TradingViewChart remounts logical components or just updates options?

        const chart = chartRef.current!;
        const series = seriesRef.current!;
        const canvas = canvasRef.current!;
        const chartContainer = chartContainerRef.current!;

        // Subscribe to engine state for visualized trades
        const unsubscribe = core.subscribe((engineState) => {
            const { portfolio, currentTime, pendingOrders } = engineState;

            // 1. Filter Visualizable Data
            const positions = portfolio?.positions || [];
            const history = portfolio?.history || [];

            // --- MARKERS (History + Active Entries) ---
            const markers: any[] = [];

            // Process History
            history.forEach(trade => {
                if (trade.symbol !== symbol) return;

                if (trade.entryTime && trade.entryTime <= currentTime) {
                    markers.push({
                        time: trade.entryTime,
                        position: trade.type === 'BUY' ? 'belowBar' : 'aboveBar',
                        color: '#FF9800', // Orange
                        shape: trade.type === 'BUY' ? 'arrowUp' : 'arrowDown',
                        text: 'IN'
                    });
                }
                if (trade.exitTime && trade.exitTime <= currentTime) {
                    markers.push({
                        time: trade.exitTime,
                        position: trade.type === 'BUY' ? 'aboveBar' : 'belowBar',
                        color: '#FF9800', // Orange
                        shape: trade.type === 'BUY' ? 'arrowDown' : 'arrowUp',
                        text: 'OUT'
                    });
                }
            });

            // Process Active Positions (Entry Marker)
            positions.forEach(pos => {
                if (pos.symbol !== symbol) return;

                markers.push({
                    time: pos.entryTime,
                    position: pos.type === 'BUY' ? 'belowBar' : 'aboveBar',
                    color: '#FF9800',
                    shape: pos.type === 'BUY' ? 'arrowUp' : 'arrowDown',
                    text: 'OPEN'
                });
            });

            markers.sort((a, b) => (a.time as number) - (b.time as number));
            series.setMarkers(markers);

            // --- PRICE LINES (SL/TP & Pending) ---
            const newKeys = new Set<string>();

            // Helper to syncing lines
            const syncLine = (id: string, price: number, color: string, title: string, lineStyle = 2, lineWidth = 1) => { // 2 = Dashed
                newKeys.add(id);
                let line = priceLinesMap.current.get(id);
                if (!line) {
                    line = series.createPriceLine({
                        price,
                        color,
                        lineWidth,
                        lineStyle,
                        axisLabelVisible: true,
                        title,
                    });
                    priceLinesMap.current.set(id, line);
                } else {
                    line.applyOptions({ price, color, title, lineStyle, lineWidth });
                }
            };

            // 1. Active Positions (SL/TP)
            positions.forEach(pos => {
                if (pos.symbol !== symbol) return;

                // Entry Price Line (Stronger, Dashed)
                syncLine(`pos_${pos.id}_entry`, pos.entryPrice, '#FF9800', `AVG ${pos.entryPrice}`, 2, 2);

                if (pos.stopLoss) {
                    // SL (Subtle, Dashed)
                    syncLine(`pos_${pos.id}_sl`, pos.stopLoss, '#EF5350', `SL`, 2, 1);
                }
                if (pos.takeProfit) {
                    // TP (Subtle, Dashed)
                    syncLine(`pos_${pos.id}_tp`, pos.takeProfit, '#26A69A', `TP`, 2, 1);
                }
            });

            // 2. Pending Orders
            pendingOrders.forEach(order => {
                if (order.symbol !== symbol) return;
                // Limit/Stop orders (Stronger, Dashed)
                const color = order.side === 'BUY' ? '#26A69A' : '#EF5350'; // Buy=Green, Sell=Red intent
                syncLine(`ord_${order.id}`, order.price, color, `${order.type} @ ${order.price}`, 2, 2);
            });

            // Cleanup removed lines
            for (const [key, line] of priceLinesMap.current.entries()) {
                if (!newKeys.has(key)) {
                    series.removePriceLine(line);
                    priceLinesMap.current.delete(key);
                }
            }

            // Trigger Canvas Line Draw (History)
            requestAnimationFrame(drawLines);
        });

        // --- DRAW TRADE LINES (Dashed Connections) ---
        const drawLines = () => {
            // ... existing canvas drawing logic ...
            if (!canvas || !chart || !series || !chartContainer) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Sync Canvas Size
            const { clientWidth, clientHeight } = chartContainer;
            if (canvas.width !== clientWidth || canvas.height !== clientHeight) {
                canvas.width = clientWidth;
                canvas.height = clientHeight;
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const timeScale = chart.timeScale();
            const state = core.getState();
            const history = state.portfolio?.history || [];

            history.forEach(trade => {
                if (trade.symbol !== symbol || !trade.entryTime || !trade.exitTime) return;

                // Coordinate calc:
                const x1 = timeScale.timeToCoordinate(trade.entryTime as any);
                const x2 = timeScale.timeToCoordinate(trade.exitTime as any);
                const y1 = series.priceToCoordinate(trade.entryPrice);
                const y2 = series.priceToCoordinate(trade.exitPrice!);

                if (x1 === null || x2 === null || y1 === null || y2 === null) return;

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.strokeStyle = '#FF9800';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
            });
        };

        // Hook into Chart Scroll
        const onScroll = () => {
            requestAnimationFrame(drawLines);
        };

        chart.timeScale().subscribeVisibleTimeRangeChange(onScroll);
        chart.timeScale().subscribeVisibleLogicalRangeChange(onScroll);

        // Initial Draw
        requestAnimationFrame(drawLines);

        return () => {
            unsubscribe();
            chart.timeScale().unsubscribeVisibleTimeRangeChange(onScroll);
            chart.timeScale().unsubscribeVisibleLogicalRangeChange(onScroll);
        };

        // We add a 'tick' or some state to force re-evaluation if refs populate?
        // Actually, in TradingViewChart, we might need a state 'isChartReady'.
    }, [core, symbol, /* refs implicitly stable */]);

};
