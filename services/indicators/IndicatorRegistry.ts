import { IndicatorMetadata, IndicatorPlugin } from '../../types/Indicator';

class IndicatorRegistryService {
    private plugins: Map<string, IndicatorPlugin> = new Map();
    private modules: Record<string, () => Promise<any>> = {};

    constructor() {
        this.initialize();
    }

    private async initialize() {
        // Dynamic import using Vite's glob feature
        // relative path from this file (services/indicators) to indicators root
        this.modules = import.meta.glob('../../indicators/*.ts');

        console.log(`[IndicatorRegistry] Found ${Object.keys(this.modules).length} plugins.`);

        for (const path in this.modules) {
            try {
                // Eager load for now to get metadata. 
                // Optimization: In real app, we might want to separate metadata to a JSON to avoid loading code.
                const mod = await this.modules[path]() as { default: IndicatorPlugin };
                const plugin = mod.default;

                if (plugin && plugin.metadata) {
                    this.register(plugin);
                } else {
                    console.warn(`[IndicatorRegistry] Invalid plugin at ${path}`);
                }
            } catch (e) {
                console.error(`[IndicatorRegistry] Failed to load ${path}`, e);
            }
        }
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

