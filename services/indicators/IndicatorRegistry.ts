import { IndicatorMetadata, IndicatorPlugin } from '../../types/Indicator';

// For Version 0.1, we might not be able to import 'demo_sma.ts' dynamically easily without the full vite setup 
// or maybe we can? 
// Let's rely on a hardcoded "Mock Registry" for v0.1 as per the plan.

class IndicatorRegistryService {
    private plugins: Map<string, IndicatorPlugin> = new Map();

    constructor() {
        this.initializeMock();
    }

    private initializeMock() {
        // Mock Data for v0.1 UI Verification
        const mockSMA: IndicatorPlugin = {
            metadata: {
                id: 'demo-sma',
                name: 'Demo SMA',
                description: 'A v0.1 Mock Indicator',
                group: 'Trend',
                version: '0.1.0'
            },
            inputSchema: [
                { id: 'period', label: 'Period', type: 'number', defaultValue: 14 }
            ],
            scope: 'symbol',
            calculate: () => []
        };

        const mockRSI: IndicatorPlugin = {
            metadata: {
                id: 'demo-rsi',
                name: 'Demo RSI',
                description: 'Another v0.1 Mock',
                group: 'Oscillator',
                version: '0.1.0'
            },
            inputSchema: [
                { id: 'length', label: 'Length', type: 'number', defaultValue: 14 }
            ],
            scope: 'symbol',
            calculate: () => []
        };

        this.register(mockSMA);
        this.register(mockRSI);
    }

    public register(plugin: IndicatorPlugin) {
        this.plugins.set(plugin.metadata.id, plugin);
        console.log(`[IndicatorRegistry] Registered: ${plugin.metadata.name}`);
    }

    public getAvailableIndicators(): IndicatorMetadata[] {
        return Array.from(this.plugins.values()).map(p => p.metadata);
    }

    public getPlugin(id: string): IndicatorPlugin | undefined {
        return this.plugins.get(id);
    }
}

export const IndicatorRegistry = new IndicatorRegistryService();
