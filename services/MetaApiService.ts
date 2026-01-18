import MetaApi from 'metaapi.cloud-sdk';
import { Candle, Timeframe } from '../types';
import { db } from './DatabaseService';

export class MetaApiService {
    private api: any;
    private account: any;
    public readonly accountId: string;
    public readonly token: string;
    private connection: any;

    constructor(token: string, accountId: string) {
        this.token = token;
        this.accountId = accountId;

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

    async connect() {
        if (this.account) return;
        try {
            this.account = await this.api.metatraderAccountApi.getAccount(this.accountId);

            if (this.account.state !== 'DEPLOYED') {
                console.log('MetaAPI: Deploying account...');
                await this.account.deploy();
            }

            console.log('MetaAPI: Waiting for connection...');
            await this.account.waitConnected();

            // Initialize the shared RPC connection
            await this.getRpcConnection();

            console.log('MetaAPI: Connected successfully.');
        } catch (error) {
            console.error('MetaAPI Connection Error:', error);
            throw error;
        }
    }

    private async getRpcConnection() {
        if (!this.account) await this.connect();

        if (!this.connection) {
            this.connection = this.account.getRPCConnection();
            await this.connection.connect();
            await this.connection.waitSynchronized();
        }

        return this.connection;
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
            let localCandles = await db.getCandles(symbol, timeframe, limit);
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
                await db.saveCandles(symbol, timeframe, sortedCandles);
                console.log(`MetaAPI: Persisted ${sortedCandles.length} candles to local DB.`);
            }

            // If we did a specific date fetch, we might return just what we found
            // If it was a standard load, and we had local data, we merge (though saveCandles implicitly handles this for next load)
            return sortedCandles;
        } catch (error) {
            console.error('MetaAPI Fetch Error:', error);
            // Fallback to whatever we have locally
            return await db.getCandles(symbol, timeframe, limit);
        }
    }

    async getSymbols(): Promise<string[]> {
        const connection = await this.getRpcConnection();
        const symbols = await connection.getSymbols();
        return symbols;
    }

    async getSymbolSpecification(symbol: string) {
        const connection = await this.getRpcConnection();
        return await connection.getSymbolSpecification(symbol);
    }

    async getAccountInformation() {
        const connection = await this.getRpcConnection();
        return await connection.getAccountInformation();
    }
}

// Singleton instance variable
let instance: MetaApiService | null = null;

export const metaApiService = (token: string, accountId: string) => {
    if (instance && instance.token === token && instance.accountId === accountId) {
        return instance;
    }

    instance = new MetaApiService(token, accountId);
    return instance;
};
