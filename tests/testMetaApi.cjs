const MetaApi = require('metaapi.cloud-sdk').default;
const MetaStats = require('metaapi.cloud-sdk').MetaStats;
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// Manual fallback for token/account ID from local files if not in .env
const DOCS_PATH = 'c:/Users/RZ1/Documents/Development/260118-Trading-Platform/docs/meta-api';

function getLocalCredential(filename) {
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
    console.log('--- STARTING METAAPI AUTOMATED TESTS (CJS) ---');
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
        } else {
            console.log('Account is already deployed.');
        }

        // 2. MetaStats - Metrics
        console.log('\n[2/5] Fetching MetaStats Metrics...');
        try {
            const metrics = await metaStats.getMetrics(accountId);
            console.log('Metrics retrieved successfully.');
            console.log(`Balance: ${metrics.balance}`);
            console.log(`Profit: ${metrics.profit}`);
            console.log(`Equity: ${metrics.equity}`);
        } catch (e) {
            console.warn(`MetaStats Metrics failed: ${e.message}.`);
        }

        // 3. MetaStats - Open Trades
        console.log('\n[3/5] Fetching Open Trades...');
        try {
            const openTrades = await metaStats.getAccountOpenTrades(accountId);
            console.log(`Found ${openTrades.length} open trades.`);
        } catch (e) {
            console.warn(`MetaStats Open Trades failed: ${e.message}`);
        }

        // 4. RPC Connection - Market Data & Account Info
        console.log('\n[4/5] Testing RPC Connection...');
        const connection = account.getRPCConnection();
        await connection.connect();
        await connection.waitSynchronized();

        const info = await connection.getAccountInformation();
        console.log(`Account Info from RPC: ${info.broker} - ${info.currency}`);

        const serverTimeFull = await connection.getServerTime();
        console.log('Full Server Time Object:', JSON.stringify(serverTimeFull, null, 2));

        // [New] 4.5. Full History Fetch (Orders & Deals)
        console.log('\n[4.5/5] Fetching Historical Orders/Deals (Last Year)...');
        const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
        const now = new Date();

        try {
            const historyOrders = await connection.getHistoryOrdersByTimeRange(oneYearAgo, now);
            console.log('History Orders Type:', typeof historyOrders);
            console.log('History Orders Raw:', JSON.stringify(historyOrders, null, 2));

            const historyDeals = await connection.getDealsByTimeRange(oneYearAgo, now);
            console.log('History Deals Type:', typeof historyDeals);
            console.log('History Deals Raw:', JSON.stringify(historyDeals, null, 2));
        } catch (e) {
            console.warn(`RPC History fetch failed: ${e.message}`);
        }

        // 5. Historical Data (Crucial for Replay Engine)
        console.log('\n[5/5] Fetching Historical M1 Candles (Pagination Test - 2000)...');
        try {
            const symbol = 'EURUSD';
            const tf = '1m';

            // We simulate the service logic here
            let allCandles = [];
            let lastTime = undefined;

            for (let i = 0; i < 2; i++) {
                console.log(`  Fetching batch ${i + 1}...`);
                const batch = await account.getHistoricalCandles(symbol, tf, lastTime, 1000);
                if (!batch || batch.length === 0) break;
                allCandles = [...batch, ...allCandles];
                lastTime = new Date(batch[0].time);
                lastTime.setMilliseconds(lastTime.getMilliseconds() - 1);
            }

            console.log(`Total candles fetched: ${allCandles.length}`);
            if (allCandles.length > 1000) {
                console.log('SUCCESS: Pagination working. Fetched more than 1000 candles.');
                console.log('Earliest candle:', allCandles[0].time);
                console.log('Latest candle:', allCandles[allCandles.length - 1].time);
            } else {
                console.log('FAILED: Pagination did not return enough data.');
            }
        } catch (e) {
            console.error(`Historical Data fetch failed: ${e.message}`);
        }

        await connection.close();
        console.log('\n--- ALL TESTS COMPLETED ---');

    } catch (error) {
        console.error('\n!!! TEST SUITE FAILED !!!');
        console.error(error.message);
        if (error.details) console.error('Details:', error.details);
    }
    process.exit(0);
}

runTests();
