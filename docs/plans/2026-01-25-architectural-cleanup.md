# Plan: Architectural Cleanup 2026-01-25

**Goal:** Decouple "God Components", remove logic-UI coupling, and standardize dependency injection in React components.

## Proposed Changes

### Components
- **DataReadinessHub.tsx**: Extract logic to `useLibraryManagement`.
- **GlobalMenuManager.tsx**: Optimize filtering with memoization.
- **SyncStatusIndicator.tsx**: Use `useSyncStatus` hook.
- **Sidebar.tsx**: Externalize mocks.

### Hooks
- **useLibraryManagement.ts**: Handles DB stats, watchlist operations, and search.
- **useSyncStatus.ts**: Wraps `SyncManager` subscription.

### Config
- **mocks.ts**: Static data for UI placeholders.

## Verification
1.  **Unit Tests**: New tests for the new hooks.
2.  **Manual**: UI functional check.
