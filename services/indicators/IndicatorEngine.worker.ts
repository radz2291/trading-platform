import { IndicatorPlugin, CalculationContext } from '../../types/Indicator';

// 1. Worker-side Registry
// We duplicate the discovery logic here because we can't pass functions (plugin.calculate) from main thread.
const plugins = new Map<string, IndicatorPlugin>();
const modules = import.meta.glob('../../indicators/*.ts');

async function loadPlugins() {
    for (const path in modules) {
        try {
            const mod = await modules[path]() as { default: IndicatorPlugin };
            if (mod.default && mod.default.metadata) {
                plugins.set(mod.default.metadata.id, mod.default);
            }
        } catch (e) {
            console.error('[Worker] Failed to load plugin:', path, e);
        }
    }
    console.log(`[Worker] Loaded ${plugins.size} indicators.`);
}

// Initial load
loadPlugins();

// 2. Message Handler
self.onmessage = async (e: MessageEvent) => {
    const { id, type, context, requestId } = e.data;

    if (type === 'CALCULATE') {
        const plugin = plugins.get(id);

        if (!plugin) {
            self.postMessage({ requestId, error: `Indicator '${id}' not found in worker.` });
            return;
        }

        try {
            console.log(`[Worker] Calculating ${id}...`);

            // Inject Worker-side utils
            const augmentedContext: CalculationContext = {
                ...context,
                utils: {
                    sma: (d: number[], p: number) => [], // TODO: Implement real math lib here
                    ema: (d: number[], p: number) => []
                },
                getData: () => [] // TODO: Implement data fetching via postMessage request (async)
            };

            // Run the calculation
            const result = plugin.calculate(augmentedContext);

            // Send back result
            self.postMessage({ requestId, result });
        } catch (err: any) {
            self.postMessage({ requestId, error: err.message });
        }
    }
};

// TS workaround for "self" in worker
export { };
