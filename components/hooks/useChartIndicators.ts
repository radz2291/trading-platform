import { IChartApi } from 'lightweight-charts';
import { useUI } from '../../context/UIContext';
import { useIndicatorSession } from './useIndicatorSession';
import { useIndicatorRenderer } from './useIndicatorRenderer';

interface UseChartIndicatorsProps {
    chartRef: React.MutableRefObject<IChartApi | null>;
    symbol: string;
    timeframe: string;
}

export const useChartIndicators = ({ chartRef, symbol, timeframe }: UseChartIndicatorsProps) => {
    const { state: uiState } = useUI();

    // 1. Manage Data & Worker Session
    const { sessions, version } = useIndicatorSession(symbol, timeframe);

    // 2. Manage Rendering
    useIndicatorRenderer(chartRef, uiState.activeIndicators, sessions, version);
};
