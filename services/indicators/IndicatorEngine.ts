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
        if (!this.worker) {
            throw new Error('Worker not initialized');
        }

        const requestId = `req_${++this.requestCounter}_${Date.now()}`;

        return new Promise((resolve, reject) => {
            this.pendingRequests.set(requestId, { resolve, reject });

            this.worker!.postMessage({
                type: 'CALCULATE',
                id,
                context, // structured clone (data only, no functions)
                requestId
            });
        });
    }

    public terminate() {
        this.worker?.terminate();
        this.worker = null;
    }
}

export const IndicatorEngine = new IndicatorEngineService();
