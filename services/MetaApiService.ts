import MetaApi from 'metaapi.cloud-sdk';
import { Candle, Timeframe } from '../types';
import { AraDatabase } from './DatabaseService';

export class MetaApiService {
    private api: any;
    private account: any;
    public readonly accountId: string;
    public readonly token: string;
    private db: AraDatabase;
    private connection: any;
    private connectPromise: Promise<void> | null = null;
    private rpcPromise: Promise<any> | null = null;
    private isResetting = false;

    constructor(token: string, accountId: string, db: AraDatabase) {
        this.token = token;
        this.accountId = accountId;
        this.db = db;

        // Handle variations in SDK exports between CJS/ESM/Browser environments
        if (typeof (MetaApi as any) === 'function') {
            this.api = new (MetaApi as any)(token);
        } else if ((MetaApi as any).default && typeof (MetaApi as any).default === 'function') {
            this.api = new (MetaApi as any).default(token);
        } else {
            console.error('MetaAPI: Could not find valid constructor in imported module', MetaApi);
            throw new Error('MetaAPI SDK initialization failed: No constructor found');
        }
    }

    async connect(): Promise<void> {
        if (this.connectPromise) return this.connectPromise;

        this.connectPromise = (async () => {
            try {
                // If we have a valid RPC connection, we are good.
                if (this.connection && this.connection.isOpen) return;

                if (!this.account) {
                    this.account = await this.api.metatraderAccountApi.getAccount(this.accountId);
                }

                if (this.account.state !== 'DEPLOYED') {
                    console.log('MetaAPI: Deploying account...');
                    await this.account.deploy();
                }

                console.log('MetaAPI: Waiting for connection...');

                // Retry logic for connection to broker
                let connected = false;
                let attempts = 0;
                const maxAttempts = 3;

                while (!connected && attempts < maxAttempts) {
                    try {
                        await this.account.waitConnected();
                        connected = true;
                    } catch (err: any) {
                        attempts++;
                        const isNoBroker = err.message?.includes('not connected to broker');

                        console.warn(`MetaAPI: Connection attempt ${attempts}/${maxAttempts} failed${isNoBroker ? ' (Not connected to broker)' : ''}.`);

                        if (attempts >= maxAttempts) throw err;
                        await new Promise(resolve => setTimeout(resolve, 3000));
                    }
                }

                // Initialize the shared RPC connection
                await this.getRpcConnection();

                console.log('MetaAPI: Connected successfully.');
            } catch (error: any) {
                this.connectPromise = null; // Reset on failure to allow retry

                if (error.name === 'TimeoutError' || error.message?.includes('TimeoutError')) {
                    console.warn('MetaAPI: Connection timed out. The app will continue in offline/cached mode.');
                    return;
                }
                console.error('MetaAPI Connection Error:', error);
                throw error;
            }
        })();

        return this.connectPromise;
    }

    private async getRpcConnection() {
        if (!this.account) await this.connect();
        if (this.rpcPromise) return this.rpcPromise;

        this.rpcPromise = (async () => {
            try {
                if (!this.connection || !this.connection.isOpen) {
                    this.connection = this.account.getRPCConnection();

                    let rpcConnected = false;
                    let rpcAttempts = 0;
                    while (!rpcConnected && rpcAttempts < 3) {
                        try {
                            await this.connection.connect();

                            // Vitality Check: Ensure the broker bridge is actually reachable.
                            // We skip waitSynchronized() here because it's prone to TimeoutErrors 
                            // and most RPC calls (symbols, history) don't strictly require it.
                            await this.connection.getServerTime();

                            rpcConnected = true;
                        } catch (err: any) {
                            rpcAttempts++;
                            console.warn(`MetaAPI: RPC Sync attempt ${rpcAttempts}/3 failed: ${err.message}`);
                            if (rpcAttempts >= 3) throw err;
                            await new Promise(resolve => setTimeout(resolve, 3000));
                        }
                    }
                }
                return this.connection;
            } catch (err) {
                this.handleConnectionFailure(err);
                throw err;
            }
        })();

        return this.rpcPromise;
    }

    /**
     * Defensive wrapper for all RPC calls.
     * Handles transient "not connected to broker" TimeoutErrors with backoff.
     */
    private async withBrokerRetry<T>(operation: (connection: any) => Promise<T>): Promise<T> {
        let attempts = 0;
        const maxAttempts = 5; // Increased for more resilience during shaky periods

        while (attempts < maxAttempts) {
            try {
                const connection = await this.getRpcConnection();
                return await operation(connection);
            } catch (err: any) {
                attempts++;
                const isBrokerError = err.message?.includes('not connected to broker') ||
                    err.message?.includes('WebSocket is closed') ||
                    err.name === 'TimeoutError';

                if (isBrokerError && attempts < maxAttempts) {
                    console.warn(`MetaAPI: RPC Operation failed (Attempt ${attempts}/${maxAttempts}). Resetting and retrying in ${3 * attempts}s...`);
                    this.handleConnectionFailure(err);
                    await new Promise(resolve => setTimeout(resolve, 3000 * attempts));
                    continue;
                }
                throw err;
            }
        }
        throw new Error('MetaAPI: Operation failed after multiple retries.');
    }

    private handleConnectionFailure(err: any) {
        if (this.isResetting) return;
        this.isResetting = true;

        console.error('MetaAPI Connection/Sync Failure:', err.message || err);

        // Reset promises to force full clean restart on next call
        this.rpcPromise = null;
        this.connectPromise = null;

        if (this.connection) {
            try {
                this.connection.close();
            } catch (ignore) { }
            this.connection = null;
        }

        this.isResetting = false;
    }

    /**
     * Fetches candles using Persistent DB first, then API.
     */
    /**
     * Fetches candles using Persistent DB first, then API.
     * Supports fetching by count (limit) or date range (start).
     */
    async fetchHistory(
        symbol: string,
        timeframe: Timeframe,
        options: { limit?: number; start?: Date } = { limit: 2000 }
    ): Promise<Candle[]> {
        const limit = options.limit || 2000;

        // 1. Try Local Database First (only if not doing a deep historical sync)
        if (!options.start) {
            let localCandles = await this.db.getCandles(symbol, timeframe, limit);
            if (localCandles.length >= limit) {
                console.log(`MetaAPI: Returning ${localCandles.length} candles from Persistent DB for ${symbol} (${timeframe})`);
                return localCandles;
            }
            console.log(`MetaAPI: Cache miss/incomplete (${localCandles.length}/${limit}). Fetching from API...`);
        } else {
            console.log(`MetaAPI: Deep sync requested from ${options.start.toISOString()}. Bypassing cache check for initial fetch.`);
        }

        // 2. Connect to API if needed
        if (!this.account) await this.connect();

        let allCandles: Candle[] = [];
        let lastStartTime: Date | undefined = undefined; // Start from latest

        try {
            while (true) {
                // Determine batch size - default 1000
                const fetchCount = 1000;
                const batch: any[] = await this.account.getHistoricalCandles(symbol, timeframe, lastStartTime, fetchCount);

                if (!batch || batch.length === 0) break;

                const formattedBatch: Candle[] = batch.map(c => ({
                    time: Math.floor(new Date(c.time).getTime() / 1000),
                    open: c.open,
                    high: c.high,
                    low: c.low,
                    close: c.close,
                    volume: c.tickVolume
                }));

                // Prepend batch (since we fetch backwards from latest)
                allCandles = [...formattedBatch, ...allCandles];

                // Update cursor for next batch (older)
                lastStartTime = new Date(batch[0].time);
                lastStartTime.setMilliseconds(lastStartTime.getMilliseconds() - 1);

                // Stop conditions
                if (options.limit && allCandles.length >= options.limit) break;
                if (options.start && lastStartTime < options.start) break;
                if (batch.length < fetchCount) break; // End of available history
            }

            const sortedCandles = allCandles.sort((a, b) => a.time - b.time);

            // 3. Persist to DB
            if (sortedCandles.length > 0) {
                // If deep sync, we might have overlap, saveCandles handles upsert
                await this.db.saveCandles(symbol, timeframe, sortedCandles);
                console.log(`MetaAPI: Persisted ${sortedCandles.length} candles to local DB.`);
            }

            // If we did a specific date fetch, we might return just what we found
            // If it was a standard load, and we had local data, we merge (though saveCandles implicitly handles this for next load)
            return sortedCandles;
        } catch (error) {
            console.error('MetaAPI Fetch Error:', error);
            // Fallback to whatever we have locally
            return await this.db.getCandles(symbol, timeframe, limit);
        }
    }

    async getSymbols(): Promise<string[]> {
        try {
            return await this.withBrokerRetry(async (conn) => {
                return await conn.getSymbols();
            });
        } catch (error) {
            console.warn('MetaAPI: Failed to fetch symbols after retries. Returning empty list.');
            return [];
        }
    }

    async getSymbolSpecification(symbol: string) {
        return await this.withBrokerRetry(async (conn) => {
            return await conn.getSymbolSpecification(symbol);
        });
    }

    async getAccountInformation() {
        return await this.withBrokerRetry(async (conn) => {
            return await conn.getAccountInformation();
        });
    }

    /**
     * Returns symbols that have cached data in the local database.
     * Useful for offline fallback.
     */
    async getDbSymbols(): Promise<string[]> {
        return await this.db.getAllSymbols();
    }
}

// Export as a clean class that can be instantiated
export default MetaApiService;
