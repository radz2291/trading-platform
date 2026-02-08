import { UniversalScannerPlugin, ScannerMetadata } from '../../types/Scanner';

class ScannerRegistryService {
    private plugins: Map<string, any> = new Map();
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
                const mod = await this.modules[path]() as any;
                const plugin = mod.default || mod.PingScanner; // Handle various export styles

                if (this.isValidPlugin(plugin)) {
                    this.plugins.set(plugin.metadata.id, plugin);
                    console.log(`[ScannerRegistry] Registered: ${plugin.metadata.name}`);
                } else {
                    console.warn(`[ScannerRegistry] Skipping malformed plugin at ${path}`);
                }
            } catch (e) {
                console.error(`[ScannerRegistry] Failed to load scanner at ${path}`, e);
            }
        }
        this.isLoaded = true;
    }

    private isValidPlugin(plugin: any): plugin is UniversalScannerPlugin {
        return (
            plugin &&
            plugin.metadata &&
            typeof plugin.metadata.id === 'string' &&
            typeof plugin.metadata.name === 'string' &&
            typeof plugin.run === 'function'
        );
    }

    public async waitForReady(): Promise<void> {
        return this.initialized;
    }

    public getPlugins(): UniversalScannerPlugin[] {
        if (!this.isLoaded) {
            console.warn('[ScannerRegistry] getPlugins called before initialization complete');
        }
        return Array.from(this.plugins.values());
    }

    public getPlugin(id: string): UniversalScannerPlugin | undefined {
        return this.plugins.get(id);
    }

    public getAvailableScanners(): ScannerMetadata[] {
        return Array.from(this.plugins.values()).map(p => p.metadata);
    }
}

export const ScannerRegistry = new ScannerRegistryService();
