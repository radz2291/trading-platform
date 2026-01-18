/**
 * SyncManager Unit Tests
 * 
 * Run with: npx tsx tests/testSyncManager.ts
 * 
 * These tests verify the priority queue logic without making real API calls.
 * Uses a mock implementation to test the queue algorithms.
 */

// =============================================================================
// Types
// =============================================================================

type SyncPriority = 'realtime' | 'high' | 'background';

interface SyncTask {
    symbol: string;
    timeframe: string;
    priority: SyncPriority;
}

interface MockState {
    status: string;
    queueLength: number;
    completedTasks: number;
    totalTasks: number;
}

// =============================================================================
// Mock SyncManager - Replicates queue logic for testing
// =============================================================================

class MockSyncManager {
    private queue: SyncTask[] = [];
    private state: MockState = {
        status: 'idle',
        queueLength: 0,
        completedTasks: 0,
        totalTasks: 0,
    };
    private listeners: Set<(state: MockState) => void> = new Set();

    constructor() { }

    private getPriorityValue(priority: SyncPriority): number {
        switch (priority) {
            case 'realtime': return 3;
            case 'high': return 2;
            case 'background': return 1;
        }
    }

    enqueue(task: SyncTask): void {
        // Check for duplicate
        const existingIndex = this.queue.findIndex(
            t => t.symbol === task.symbol && t.timeframe === task.timeframe
        );

        if (existingIndex !== -1) {
            // Upgrade priority if new is higher
            if (this.getPriorityValue(task.priority) > this.getPriorityValue(this.queue[existingIndex].priority)) {
                this.queue.splice(existingIndex, 1);
            } else {
                return;
            }
        }

        // Insert based on priority
        const insertIndex = this.queue.findIndex(
            t => this.getPriorityValue(t.priority) < this.getPriorityValue(task.priority)
        );

        if (insertIndex === -1) {
            this.queue.push(task);
        } else {
            this.queue.splice(insertIndex, 0, task);
        }

        this.state.queueLength = this.queue.length;
        this.state.totalTasks++;
        this.notifyListeners();
    }

    prioritize(symbol: string): void {
        const existingTasks = this.queue.filter(t => t.symbol === symbol);
        this.queue = this.queue.filter(t => t.symbol !== symbol);

        const prioritizedTasks = existingTasks.map(t => ({
            ...t,
            priority: 'realtime' as SyncPriority
        }));

        this.queue = [...prioritizedTasks, ...this.queue];
        this.notifyListeners();
    }

    enqueueWatchlist(watchlist: string[], timeframes: string[]): void {
        for (const symbol of watchlist) {
            for (const tf of timeframes) {
                this.enqueue({
                    symbol,
                    timeframe: tf,
                    priority: 'background'
                });
            }
        }
    }

    getState(): MockState {
        return { ...this.state };
    }

    getQueue(): SyncTask[] {
        return [...this.queue];
    }

    subscribe(listener: (state: MockState) => void): () => void {
        this.listeners.add(listener);
        listener(this.getState());
        return () => this.listeners.delete(listener);
    }

    private notifyListeners(): void {
        this.listeners.forEach(l => l(this.getState()));
    }

    // Simulate processing for testing
    simulateProcessing(): string[] {
        const order: string[] = [];
        while (this.queue.length > 0) {
            const task = this.queue.shift()!;
            order.push(`${task.symbol}/${task.timeframe}[${task.priority}]`);
            this.state.completedTasks++;
        }
        this.state.status = 'idle';
        this.state.queueLength = 0;
        return order;
    }

    reset(): void {
        this.queue = [];
        this.state = {
            status: 'idle',
            queueLength: 0,
            completedTasks: 0,
            totalTasks: 0,
        };
    }
}

// =============================================================================
// Test Runner
// =============================================================================

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try {
        fn();
        console.log(`✅ ${name}`);
        passed++;
    } catch (error: unknown) {
        console.log(`❌ ${name}`);
        if (error instanceof Error) {
            console.log(`   Error: ${error.message}`);
        }
        failed++;
    }
}

function assertEqual<T>(actual: T, expected: T, message?: string) {
    const actualStr = JSON.stringify(actual);
    const expectedStr = JSON.stringify(expected);
    if (actualStr !== expectedStr) {
        throw new Error(`${message || 'Assertion failed'}\n   Expected: ${expectedStr}\n   Actual: ${actualStr}`);
    }
}

function assertArrayEquals(actual: string[], expected: string[], message?: string) {
    if (actual.length !== expected.length) {
        throw new Error(`${message || 'Array length mismatch'}\n   Expected: ${expected.length}\n   Actual: ${actual.length}`);
    }
    for (let i = 0; i < actual.length; i++) {
        if (actual[i] !== expected[i]) {
            throw new Error(`${message || 'Array mismatch at index ' + i}\n   Expected: ${expected[i]}\n   Actual: ${actual[i]}`);
        }
    }
}

// =============================================================================
// Tests
// =============================================================================

console.log('\n========================================');
console.log('SyncManager Unit Tests');
console.log('========================================\n');

// Test 1: Basic enqueue
test('Basic enqueue adds task to queue', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    assertEqual(manager.getQueue().length, 1);
    assertEqual(manager.getQueue()[0].symbol, 'EURUSD');
});

// Test 2: Priority ordering
test('Higher priority tasks go to front of queue', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'GBPUSD', timeframe: '1h', priority: 'realtime' });
    manager.enqueue({ symbol: 'USDJPY', timeframe: '1h', priority: 'high' });

    const queue = manager.getQueue();
    assertEqual(queue[0].symbol, 'GBPUSD', 'Realtime should be first');
    assertEqual(queue[1].symbol, 'USDJPY', 'High should be second');
    assertEqual(queue[2].symbol, 'EURUSD', 'Background should be last');
});

// Test 3: Duplicate prevention
test('Duplicate tasks are not added (same priority)', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    assertEqual(manager.getQueue().length, 1, 'Should have only 1 task');
});

// Test 4: Duplicate with priority upgrade
test('Duplicate task with higher priority replaces existing', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'GBPUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'realtime' });

    const queue = manager.getQueue();
    assertEqual(queue[0].symbol, 'EURUSD', 'EURUSD should now be first');
    assertEqual(queue[0].priority, 'realtime', 'Priority should be upgraded');
    assertEqual(queue.length, 2, 'Should still have only 2 tasks');
});

// Test 5: prioritize() function
test('prioritize() bumps symbol tasks to realtime at front', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'GBPUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'EURUSD', timeframe: '15m', priority: 'background' });

    manager.prioritize('EURUSD');

    const queue = manager.getQueue();
    assertEqual(queue[0].symbol, 'EURUSD', 'EURUSD/1h should be first');
    assertEqual(queue[0].priority, 'realtime');
    assertEqual(queue[1].symbol, 'EURUSD', 'EURUSD/15m should be second');
    assertEqual(queue[1].priority, 'realtime');
    assertEqual(queue[2].symbol, 'GBPUSD', 'GBPUSD should be last');
});

// Test 6: enqueueWatchlist
test('enqueueWatchlist adds all symbol/timeframe combinations', () => {
    const manager = new MockSyncManager();
    manager.enqueueWatchlist(['EURUSD', 'GBPUSD'], ['1h', '15m']);

    const queue = manager.getQueue();
    assertEqual(queue.length, 4, 'Should have 4 tasks (2 symbols × 2 timeframes)');
});

// Test 7: Processing order simulation
test('Processing order respects priority', () => {
    const manager = new MockSyncManager();

    // Add background tasks first
    manager.enqueueWatchlist(['EURUSD', 'GBPUSD'], ['1h']);

    // Then add realtime task (simulating user switch)
    manager.enqueue({ symbol: 'USDJPY', timeframe: '1h', priority: 'realtime' });

    const order = manager.simulateProcessing();

    assertEqual(order[0], 'USDJPY/1h[realtime]', 'Realtime should process first');
});

// Test 8: Real-world scenario - symbol switch mid-sync
test('Symbol switch during sync prioritizes new symbol', () => {
    const manager = new MockSyncManager();

    // Initial watchlist sync in progress
    manager.enqueueWatchlist(['EURUSD', 'GBPUSD', 'USDJPY'], ['1h', '15m']);

    // User switches to XAUUSD
    manager.prioritize('XAUUSD');
    manager.enqueue({ symbol: 'XAUUSD', timeframe: '1h', priority: 'realtime' });

    const order = manager.simulateProcessing();

    assertEqual(order[0], 'XAUUSD/1h[realtime]', 'Active symbol should process first');
});

// Test 9: State subscription
test('State subscribers are notified on enqueue', () => {
    const manager = new MockSyncManager();
    let notifyCount = 0;
    let lastState: MockState | null = null;

    manager.subscribe((state) => {
        notifyCount++;
        lastState = state;
    });

    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });

    assertEqual(notifyCount, 2, 'Should be notified on subscribe + enqueue');
    assertEqual(lastState?.queueLength, 1);
});

// Test 10: Different timeframes same symbol
test('Same symbol different timeframes are separate tasks', () => {
    const manager = new MockSyncManager();
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
    manager.enqueue({ symbol: 'EURUSD', timeframe: '15m', priority: 'background' });
    manager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' }); // Duplicate

    assertEqual(manager.getQueue().length, 2, 'Should have 2 distinct tasks');
});

// =============================================================================
// Summary
// =============================================================================

console.log('\n========================================');
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log('========================================\n');

if (failed > 0) {
    process.exit(1);
} else {
    console.log('🎉 All tests passed!\n');
    process.exit(0);
}
