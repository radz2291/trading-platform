import MetaApi from 'metaapi.cloud-sdk';
const MetaStats = (MetaApi as any).MetaStats;
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Manual fallback for token/account ID from local files if not in .env
const DOCS_PATH = 'c:/Users/RZ1/Documents/Development/260118-Trading-Platform/docs/meta-api';

function getLocalCredential(filename: string): string {
    const filePath = path.join(DOCS_PATH, filename);
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8').trim();
    }
    return '';
}

dotenv.config({ path: '.env.local' });

const token = process.env.META_API_TOKEN || getLocalCredential('API-access-token.txt');
const accountId = process.env.META_API_ACCOUNT_ID || getLocalCredential('ID.txt');

if (!token || !accountId) {
    console.error('CRITICAL: MetaAPI Token or Account ID missing.');
    process.exit(1);
}

const api = new MetaApi(token);
const metaStats = new MetaStats(token);

async function runTests() {
    console.log('--- STARTING METAAPI AUTOMATED TESTS ---');
    console.log(`Account ID: ${accountId}`);

    try {
        // 1. Account Management API
        console.log('\n[1/5] Fetching Account Details...');
        const account = await api.metatraderAccountApi.getAccount(accountId);
        console.log(`Account Name: ${account.name}`);
        console.log(`State: ${account.state}`);
        console.log(`Connection Status: ${account.connectionStatus}`);

        if (account.state !== 'DEPLOYED') {
            console.log('Account is not deployed. Attempting deployment...');
            await account.deploy();
            await account.waitConnected();
        }

        // 2. MetaStats - Metrics
        console.log('\n[2/5] Fetching MetaStats Metrics...');
        try {
            const metrics = await metaStats.getMetrics(accountId);
            console.log('Metrics retrieved successfully.');
            console.log(`Balance: ${metrics.balance}`);
            console.log(`Profit: ${metrics.profit}`);
            console.log(`Equity: ${metrics.equity}`);
        } catch (e: any) {
            console.warn(`MetaStats Metrics failed: ${e.message}. (Ensure MetaStats is enabled for this account)`);
        }

        // 3. MetaStats - Open Trades
        console.log('\n[3/5] Fetching Open Trades...');
        try {
            const openTrades = await metaStats.getAccountOpenTrades(accountId);
            console.log(`Found ${openTrades.length} open trades.`);
        } catch (e: any) {
            console.warn(`MetaStats Open Trades failed: ${e.message}`);
        }

        // 4. RPC Connection - Market Data & Account Info
        console.log('\n[4/5] Testing RPC Connection...');
        const connection = account.getRPCConnection();
        await connection.connect();
        await connection.waitSynchronized();

        const info = await connection.getAccountInformation();
        console.log(`Account Info from RPC: ${info.broker} - ${info.currency}`);

        const serverTime = await connection.getServerTime();
        console.log(`Server Time: ${serverTime.serverTime}`);

        // 5. Historical Data (Crucial for Replay Engine)
        console.log('\n[5/5] Fetching Historical M1 Candles (Last 10)...');
        try {
            const symbol = 'EURUSD';
            const candles = await account.getHistoricalCandles(symbol, '1m');
            if (candles && candles.length > 0) {
                console.log(`Successfully fetched ${candles.length} candles for ${symbol}`);
                console.log('Latest Candle Time:', candles[candles.length - 1].time);
            } else {
                console.log(`No candles returned for ${symbol}.`);
            }
        } catch (e: any) {
            console.error(`Historical Data fetch failed: ${e.message}`);
        }

        await connection.close();
        console.log('\n--- ALL TESTS COMPLETED ---');

    } catch (error: any) {
        console.error('\n!!! TEST SUITE FAILED !!!');
        console.error(error.message);
        if (error.details) console.error('Details:', error.details);
    }
    process.exit(0);
}

runTests();
