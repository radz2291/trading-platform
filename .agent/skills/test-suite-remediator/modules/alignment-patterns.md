# Alignment Patterns: DI-Based Mocking

This module contains templates and strategies for aligning test suites with clean architectural patterns (Dependency Injection).

## 1. Transitioning from Global Mocking to Constructor Injection

**Fragile Pattern (Global Overrides):**
```typescript
// Global override with side effects
jest.mock('../../services/MyService');
import { MyService } from '../../services/MyService';

it('tests component', () => {
    // Hidden side effect: MyService is now globally mocked
    const system = new System(); 
});
```

**Robust Pattern (DI Alignment):**
```typescript
it('tests component', () => {
    const mockService = { 
        doWork: jest.fn().mockReturnValue(true) 
    } as any;
    
    // Explicit injection: No hidden side effects, mirrors Production setup
    const system = new System(mockService); 
});
```

## 2. Standardizing the "Service Stack"

When testing components (UI or otherwise), ensure they are provided with the necessary context/services explicitly.

**Standard Injection Template:**
```typescript
const TestContext: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ServiceProvider>      {/* Core domain logic */}
        <DataProvider>         {/* Persistence/State */}
            <NotificationProvider> {/* Side effects */}
                {children}
            </NotificationProvider>
        </DataProvider>
    </ServiceProvider>
);
```

## 3. Mocking Deep Dependency Graphs

For complex services, provide all sub-dependencies explicitly.

**Template for Deep Injection:**
```typescript
const subServiceA = new SubServiceA(); 
const subServiceB = new SubServiceB();
const externalApi = { fetch: jest.fn().mockResolvedValue([]) } as any;

const coreSystem = new CoreSystem(
    subServiceA,
    subServiceB,
    { getState: jest.fn() } as any, // stateManager
    externalApi,
    { log: jest.fn() } as any       // logger
);
```
