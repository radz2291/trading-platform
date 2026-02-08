
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

import { globalCore } from './context/EngineContext';
import { loadSessionState } from './context/DataContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Optimization: Instant Hydration (TradingView-grade startup)
// We kick off the database read for the active symbol BEFORE React even starts rendering.
// This ensures that by the time the Chart component mounts, the data is likely already in memory.
try {
  const { symbol, timeframe } = loadSessionState();
  if (symbol) {
    console.time('[InstantInit]');
    globalCore.setMasterSymbol(symbol);

    // 1. Hot-Path: Try to load from LocalStorage (Sync, <5ms)
    const hasHotData = globalCore.loadHotData(symbol, timeframe);
    if (hasHotData) {
      console.log('[InstantInit] Hot-Path successful. Chart should render immediately.');
    }

    // 2. Warm-Path: Load from IndexedDB (Async, ~100-300ms)
    // Limit early hydration to 1000 candles to ensure fast startup on large DBs
    globalCore.hydrate(symbol, timeframe, 1000).then(() => {
      console.timeEnd('[InstantInit]');
    });
  }
} catch (e) {
  console.warn('[InstantInit] Failed', e);
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
