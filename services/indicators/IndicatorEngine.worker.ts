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

// 2. Session State
interface Session {
    id: string; // instanceId
    pluginId: string;
    context: CalculationContext; // Stores the full history
}

const sessions = new Map<string, Session>();

// 3. Message Handler
self.onmessage = async (e: MessageEvent) => {
    const { type, payload, requestId } = e.data;

    // A. INIT_SESSION
    if (type === 'INIT_SESSION') {
        const { instanceId, pluginId, context } = payload;
        const plugin = plugins.get(pluginId);

        if (!plugin) {
            self.postMessage({ requestId, error: `Indicator '${pluginId}' not found.` });
            return;
        }

        // Store session
        sessions.set(instanceId, {
            id: instanceId,
            pluginId,
            context
        });

        // Run Initial Calculation
        runCalculation(requestId, instanceId);
        return;
    }

    // B. UPDATE_SESSION
    if (type === 'UPDATE_SESSION') {
        const { instanceId, candles, replaceLast } = payload; // candles is Candle[] (new data)
        const session = sessions.get(instanceId);

        if (!session) {
            self.postMessage({ requestId, error: `Session '${instanceId}' not found.` });
            return;
        }

        // Append Data (Incremental Data Transport)
        if (candles && candles.length > 0) {
            if (replaceLast && session.context.mainSeries.length > 0) {
                // If replacing, remove the last one first
                session.context.mainSeries.pop();
            }
            session.context.mainSeries.push(...candles);
        }

        // Run Calculation
        runCalculation(requestId, instanceId);
        return;
    }

    // C. CLEANUP_SESSION
    if (type === 'CLEANUP_SESSION') {
        const { instanceId } = payload;
        sessions.delete(instanceId);
        self.postMessage({ requestId, result: 'ok' });
        return;
    }

    // Legacy Support (Stateless)
    if (type === 'CALCULATE') {
        const { id, context } = e.data; // e.data structure differs slightly in legacy
        // ... (keep legacy if needed, but we can deprecate for V0.5)
        // Re-mapping legacy to a temp session would be cleaner but let's just handle it
        handleLegacyCalculate(e.data, requestId);
    }
};

async function runCalculation(requestId: string, instanceId: string) {
    const session = sessions.get(instanceId);
    if (!session) return;

    const plugin = plugins.get(session.pluginId);
    if (!plugin) return;

    try {
        // Inject Worker-side utils (re-injecting to ensure fresh closure if needed)
        // For optimization, we should define utils once.
        const augmentedContext: CalculationContext = {
            ...session.context,
            utils: {
                sma: (d: number[], p: number) => calculateSMA(d, p),
                ema: (d: number[], p: number) => calculateEMA(d, p),
                stddev: (d: number[], p: number) => calculateStdDev(d, p)
            },
            getData: () => [] // Placeholder
        };

        const result = plugin.calculate(augmentedContext);
        self.postMessage({ requestId, result });

    } catch (err: any) {
        self.postMessage({ requestId, error: err.message });
    }
}

// Minimal Math Lib for Worker (Placeholder for now)
function calculateSMA(data: number[], period: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < data.length; i++) {
        if (i < period - 1) {
            result.push(NaN);
            continue;
        }
        let sum = 0;
        for (let j = 0; j < period; j++) sum += data[i - j];
        result.push(sum / period);
    }
    return result;
}

function calculateEMA(data: number[], period: number): number[] {
    const result: number[] = [];
    const k = 2 / (period + 1);
    let ema = data[0];
    result.push(ema);
    for (let i = 1; i < data.length; i++) {
        ema = data[i] * k + ema * (1 - k);
        result.push(ema);
    }
    return result;
}

function calculateStdDev(data: number[], period: number): number[] {
    const result: number[] = [];
    const sma = calculateSMA(data, period);

    for (let i = 0; i < data.length; i++) {
        if (i < period - 1) {
            result.push(NaN);
            continue;
        }

        let sumSq = 0;
        for (let j = 0; j < period; j++) {
            const val = data[i - j];
            const mean = sma[i];
            sumSq += Math.pow(val - mean, 2);
        }

        result.push(Math.sqrt(sumSq / period));
    }
    return result;
}

function handleLegacyCalculate(data: any, requestId: string) {
    // ... (Legacy implementation logic moved here or just unsupported)
    // For strict V0.5 cleanup, we might remove it, but let's implement simple fallback
    const { id, context } = data;
    const plugin = plugins.get(id);
    if (plugin) {
        try {
            // Mock context as before
            const augmented = { ...context, utils: { sma: calculateSMA, ema: calculateEMA }, getData: () => [] };
            const result = plugin.calculate(augmented);
            self.postMessage({ requestId, result });
        } catch (e: any) { self.postMessage({ requestId, error: e.message }); }
    }
}

// TS workaround for "self" in worker
export { };
