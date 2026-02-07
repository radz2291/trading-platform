import { CalculationContext, IndicatorResult } from '../../types/Indicator';

type WorkerResponse = {
    requestId: string;
    result?: IndicatorResult;
    error?: string;
};

class IndicatorEngineService {
    private worker: Worker | null = null;
    private pendingRequests = new Map<string, { resolve: (val: any) => void; reject: (err: any) => void }>();
    private requestCounter = 0;

    constructor() {
        this.initListner();
    }

    private initListner() {
        if (typeof window !== 'undefined') {
            // Vite specific worker import
            this.worker = new Worker(new URL('./IndicatorEngine.worker.ts', import.meta.url), {
                type: 'module' // Important for import.meta.glob inside worker
            });

            this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
                const { requestId, result, error } = e.data;
                const handler = this.pendingRequests.get(requestId);

                if (handler) {
                    if (error) handler.reject(new Error(error));
                    else handler.resolve(result);

                    this.pendingRequests.delete(requestId);
                }
            };

            console.log('[IndicatorEngine] Worker initialized.');
        }
    }

    public async runIndicator(id: string, context: Omit<CalculationContext, 'utils' | 'getData'>): Promise<IndicatorResult> {
        // Legacy: Wrapper around single-shot
        return this.initSession('legacy_oneshot_' + Date.now(), id, context);
    }

    public async initSession(instanceId: string, pluginId: string, context: Omit<CalculationContext, 'utils' | 'getData'>): Promise<IndicatorResult> {
        return this.sendRequest('INIT_SESSION', { instanceId, pluginId, context });
    }

    public async updateSession(instanceId: string, candles: any[], replaceLast: boolean = false): Promise<IndicatorResult> {
        // Optimization: Use Transferable Objects for large updates
        // We serialize the candles into a Float64Array to excessive cloning.
        if (candles.length > 0) {
            const buffer = this.serializeCandles(candles);

            // We transfer the buffer to the worker (zero-copy)
            // Note: We need to send the 'buffer' property of the Float64Array
            return this.sendRequest('UPDATE_SESSION', { instanceId, payload: buffer, replaceLast }, [buffer.buffer]);
        }

        return this.sendRequest('UPDATE_SESSION', { instanceId, candles: [], replaceLast });
    }

    private serializeCandles(candles: any[]): Float64Array {
        // Schema: Time, Open, High, Low, Close, Volume (6 floats per candle)
        const STRIDE = 6;
        const buffer = new Float64Array(candles.length * STRIDE);

        for (let i = 0; i < candles.length; i++) {
            const c = candles[i];
            const offset = i * STRIDE;
            buffer[offset + 0] = c.time;
            buffer[offset + 1] = c.open;
            buffer[offset + 2] = c.high;
            buffer[offset + 3] = c.low;
            buffer[offset + 4] = c.close;
            buffer[offset + 5] = c.volume || 0;
        }
        return buffer;
    }

    public async cleanupSession(instanceId: string): Promise<void> {
        // fire and forget for cleanup usually, or wait ack
        await this.sendRequest('CLEANUP_SESSION', { instanceId });
    }

    private async sendRequest(type: string, payload: any, transfer: Transferable[] = []): Promise<any> {
        if (!this.worker) throw new Error('Worker not initialized');

        const requestId = `req_${++this.requestCounter}_${Date.now()}`;

        return new Promise((resolve, reject) => {
            this.pendingRequests.set(requestId, { resolve, reject });
            this.worker!.postMessage({ type, payload, requestId }, transfer);
        });
    }

    public terminate() {
        this.worker?.terminate();
        this.worker = null;
    }
}

export const IndicatorEngine = new IndicatorEngineService();
