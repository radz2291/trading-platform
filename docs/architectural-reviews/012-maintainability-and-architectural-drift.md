# Architectural Critique: Maintainability & Architectural Drift

## Root Cause Analysis
The system is suffering from "Architectural Drift" where new patterns (like the Headless Engine) are introduced but not fully migrated to, leading to hybrid states and duplicated logic. Tight coupling between the React layer and core engines prevents effective testing and modularity.

## Key Issues

### 1. Violation of "Single Source of Truth" (State Duplication)
- **Problem**: `DataContext.tsx` maintains state (`availableAssets`, `isAssetsLoading`) that should be owned by `DataInventoryEngine`.
- **Impact**: Duplicated logic streams, increased bug surface, and desynchronization risks.

### 2. Hardcoded Dependency Composition
- **Problem**: `EngineContext.tsx` manually instantiates engines (`new MarketEngine()`, etc.) instead of using proper Dependency Injection.
- **Impact**: Tight coupling makes swapping engines for mocks or alternative implementations difficult.

### 3. Inconsistent Singleton Patterns
- **Problem**: Three different patterns for global instances:
    - `DatabaseService`: Instantiated constant.
    - `SyncManager`: Accessor function.
    - `MetaApiService`: Factory function singleton.
- **Impact**: High cognitive load for developers to understand how to access different services.

### 4. Logic Leakage into UI Components
- **Problem**: `DataReadinessHub.tsx` (sync/cache logic) and `GlobalMenuManager.tsx` (derived watchdog state) contain business logic.
- **Impact**: Reduced reusability and harder to test business logic outside of React.

### 5. Ambiguous Data Flow (Prop Drilling vs. Context)
- **Problem**: Hybrid approach in `App.tsx` (passing `currentAsset` via props while others use hooks).
- **Impact**: Obscures data lineage and makes refactoring difficult.

### 6. Fragile Test Interdependence
- **Problem**: Heavy reliance on module-level mocks (`vi.mock`) instead of instance injection.
- **Impact**: Tests are brittle and break when internal structures change, even if public APIs remain the same.

## Recommendations
1. **Centralize State**: Move asset state entirely into `DataInventoryEngine` and have `DataContext` purely adapt the engine's state.
2. **Engine Factory**: Implement a factory to assemble dependencies once at the application root, avoiding Service Locator anti-patterns.
3. **Inject Dependencies**: Ensure all engines and services receive their dependencies via constructor injection.
4. **Extract Logic**: Move orchestration logic from `DataReadinessHub` and `GlobalMenuManager` into appropriate engines.
5. **Unified Data Flow**: Standardize on either Context or Hooks for data access, minimizing prop drilling for global state.
6. **Instance-based Testing**: Refactor tests to use injected mocks where possible.
