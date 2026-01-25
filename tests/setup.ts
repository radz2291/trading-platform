
import '@testing-library/jest-dom';

// Simple IndexDB mock for Dexie in JSDOM
const indexedDB = {
    open: () => ({
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
    }),
};

Object.defineProperty(global, 'indexedDB', {
    value: indexedDB,
});

Object.defineProperty(global, 'IDBKeyRange', {
    value: {},
});
