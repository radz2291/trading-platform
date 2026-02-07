import { ScannerPlugin } from '../../types/Scanner';

class ScannerRegistryService {
    private plugins: Map<string, ScannerPlugin> = new Map();
    private modules: Record<string, () => Promise<any>> = {};
    private initialized: Promise<void>;
    private isLoaded: boolean = false;

    constructor() {
        this.initialized = this.initialize();
    }

    private async initialize() {
        // Discovery at root /scanners/*.ts
        this.modules = import.meta.glob('../../scanners/*.ts');

        console.log(`[ScannerRegistry] Found ${Object.keys(this.modules).length} potential scanners.`);

        for (const path in this.modules) {
            try {
                const mod = await this.modules[path]() as { default: ScannerPlugin };
                const plugin = mod.default;

                if (plugin && plugin.metadata) {
                    this.plugins.set(plugin.metadata.id, plugin);
                    console.log(`[ScannerRegistry] Registered: ${plugin.metadata.name}`);
                }
            } catch (e) {
                console.error(`[ScannerRegistry] Failed to load scanner at ${path}`, e);
            }
        }
        this.isLoaded = true;
    }

    public async waitForReady(): Promise<void> {
        return this.initialized;
    }

    public getPlugins(): ScannerPlugin[] {
        if (!this.isLoaded) {
            console.warn('[ScannerRegistry] getPlugins called before initialization complete');
        }
        return Array.from(this.plugins.values());
    }

    public getPlugin(id: string): ScannerPlugin | undefined {
        return this.plugins.get(id);
    }
}

export const ScannerRegistry = new ScannerRegistryService();
