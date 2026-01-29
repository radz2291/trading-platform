---
name: identifying-headless-candidates
description: Analyzes the codebase to identify domain logic that is improperly coupled with the UI layer and must be extracted into a headless engine. Use when you encounter complex state machines, simulations, or high-frequency updates inside React components.
---

# Identifying Headless Candidates

## When to use this skill
- You notice a React Context or Component handling complex domain rules (e.g., PnL calculation, physics, scheduling).
- The state updates faster than the screen refresh rate (60Hz) or requires precise time synchronization.
- You encounter "Effect Chains" (one `useEffect` triggering another) to maintain state consistency.
- The UI feels sluggish or "laggy" despite simple rendering logic.
- You need to run the same logic in different environments (e.g., Worker, CLI, or SSR) without React.

## The Principle of "Logic Integrity"
Keeping complex domain logic inside the UI layer is **architecturally unsound**. The UI should be a *reflection* of the engine's state, not the engine itself. If you find logic that "calculates the truth" inside a component, it is a candidate for headless extraction.

## Diagnosis Checklist (The "Not Normal" Test)
If **2 or more** of these are true, the logic MUST be extracted:

- [ ] **Data/Visual Drift**: Does the calculated state (e.g., PnL, position) ever "lag" behind the visual data (e.g., candle update)?
- [ ] **Environment Gravity**: Can this logic be easily moved to a Web Worker or a Node.js script without importing React?
- [ ] **Frequency Mismatch**: Does the engine need to "tick" at a different rate than the browser's render loop?
- [ ] **State Complexity**: Are there >5 `useEffect` hooks or complex `useMemo` blocks just to keep state "synced"?
- [ ] **Execution Integrity**: If the user minimizes the tab, does the logic need to continue running precisely? (React may pause/throttle).

## Architecture Blueprint: The Headless Bridge
When a candidate is identified, follow this pattern:

### 1. The Headless Engine (Pure TS)
Create a class that contains **all** domain state and methods.
```typescript
class MyEngine {
  private state: State;
  private listeners: Set<(s: State) => void>;
  
  tick() { /* All logic here */ }
  getState() { return { ...this.state }; }
  subscribe(cb) { /* ... */ }
}
```

### 2. The Bridge (React Context/Hook)
Use `useRef` to hold the engine instance and `useEffect` to sync it with React state.
```typescript
const engine = useRef(new MyEngine());
const [state, setState] = useState(engine.current.getState());

useEffect(() => {
  return engine.current.subscribe(newState => setState(newState));
}, []);
```

## Anti-Patterns to Avoid
- **Context as Engine**: Using `useState` inside a Context to run high-frequency simulations.
- **Hook-Only Logic**: Spreading "engine logic" across 5 different custom hooks that depend on each other.
- **Render-Triggered Logic**: Doing heavy calculations directly in the render body or `useMemo` to "stay in sync."
