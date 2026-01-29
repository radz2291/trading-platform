# Drift Detection Criteria

How to recognize that a system is becoming "Fragile" and needs proactive shielding.

## 1. High Coupling Coefficient
- **Sign**: Changing a CSS class or a local state variable in Component A causes a test failure in Component B.
- **Vulnerability**: Future refactors will be "expensive" and "scary," leading to technical debt.

## 2. Mock Fatigue
- **Sign**: To test a single function, you have to mock 5+ external libraries or 3+ layers of context.
- **Vulnerability**: The test is verifying that your *mocks* work, rather than the system. The test will likely pass even if the real integration is broken.

## 3. The "Boolean Explosion"
- **Sign**: A component's behavior is managed by a combination of 3 or more independent booleans (e.g., `isLoading`, `isReplaying`, `isSyncing`).
- **Vulnerability**: There are $2^n$ possible states. It is nearly certain that some combinations (e.g., `isLoading=true` + `isReplaying=true`) were never tested and contain bugs.

## 4. Implicit Environmental Dependence
- **Sign**: Tests only pass when run in a specific timezone, on a specific screen resolution, or with a specific sequence of previous tests.
- **Vulnerability**: The system has "Global State" hidden in the environment. It will fail in CI or on a different developer's machine.
