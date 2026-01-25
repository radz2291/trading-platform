# Environment Shim Templates

Standardized mocks for system and browser APIs that are missing or incomplete in isolated test environments (JSDOM, CI, headless).

## 1. Persistence API Shim (IndexedDB)

Add this to your test setup to satisfy libraries relying on client-side storage (like IndexedDB).

```typescript
const indexedDBMock = {
    open: () => ({
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
    }),
};

Object.defineProperty(global, 'indexedDB', {
    value: indexedDBMock,
});

Object.defineProperty(global, 'IDBKeyRange', {
    value: {},
});
```

## 2. Layout & Observer Shims

Necessary when testing components that rely on parent container dimensions or visual changes.

**ResizeObserver:**
```typescript
global.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
}));
```

## 3. Environment Calibration

When testing logic that depends on environment-specific constants (like viewport size or time), ensure the environment is calibrated.

**Viewport Dimensions:**
```typescript
// Define predictable dimensions for responsive layout tests
Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 768 });
Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
```

**System Time (Global Mocking):**
```typescript
// Ensure time-dependent tests are deterministic
jest.useFakeTimers().setSystemTime(new Date('2026-01-25T00:00:00Z'));
```
