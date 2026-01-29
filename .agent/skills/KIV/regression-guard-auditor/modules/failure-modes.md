# Failure Modes Library

This module defines common "Failure Archetypes" that often escape traditional unit tests but cause major regressions during architectural refactors.

## 1. The "Sticky State" (State Leakage)
**Symptoms**: A component works correctly on the first use, but behaves strangely on the second or third use.
**Cause**: State is not properly reset between transitions or user sessions.
**Audit Check**: "Does restarting the operation without refreshing the environment yield the same result?"

## 2. The "Phantom Race" (Async Drift)
**Symptoms**: Data is missing or "stale" intermittently, especially on slow networks or high-load environments.
**Cause**: Assumptions that Task A will finish before Task B starts, without explicit synchronization.
**Audit Check**: "If I artificially delay this specific promise by 500ms, does the UI still show consistent data?"

## 3. The "In-Memory Divergence" (Persistence Parity)
**Symptoms**: The app looks correct in the browser, but refreshing the page causes data loss or changes.
**Cause**: The in-memory state (React State / Store) was updated, but the persistence layer (Database / API) failed silently or hasn't started yet.
**Audit Check**: "Is there a single source of truth, or are we 'optimistically' updating local state without a rollback mechanism?"

## 4. The "Contract Ghost" (Interface Drift)
**Symptoms**: A change in Service A's return type is technically handled by TypeScript, but Service B's logic makes a legacy assumption about the data's *meaning*.
**Cause**: Implicit contracts that aren't codified in types or tests.
**Audit Check**: "What does Component B *assume* about the sorted order, length, or uniqueness of the data from Service A?"
