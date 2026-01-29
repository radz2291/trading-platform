---
name: integration-first-design
description: Use AFTER brainstorming and BEFORE planning. Forces analysis of how new features integrate with existing data flows, state management, and UI observability. Prevents "local correctness" that breaks system coherence.
---

# Integration-First Design: The System Coherence Gate

## When to use this skill
- After brainstorming approves a feature concept
- Before creating an implementation plan
- When adding any feature that touches shared state or data
- When implementing any mutation (create, update, delete)

## The Iron Law
```
NO IMPLEMENTATION PLAN WITHOUT INTEGRATION ANALYSIS FIRST
```

If you cannot answer the Five Wheres, you are not ready to plan.

---

## Core Principle: UI Must Be Truthful

The frontend is the user's window into the system. If the UI lies—shows stale data, displays deleted records, or fails to reflect background changes—trust is destroyed.

**Every feature must pass this test:**
> "If I perform this action, will the UI immediately and accurately reflect the new state of the world?"

If the answer is "no" or "maybe," you have an integration gap.

---

## The Five Wheres Protocol

Before ANY implementation plan, answer these questions:

### 1. Where does this data LIVE?
- [ ] Memory (React state, Context)
- [ ] LocalStorage
- [ ] IndexedDB
- [ ] Server/API
- [ ] Multiple? → **List all locations**

### 2. Where is this data COPIED?
Identify every component or service that holds a reference:
- [ ] Which React contexts hold this data?
- [ ] Which components cache derived versions?
- [ ] Are there any intervals or effects that snapshot this data?

### 3. Where does this data FLOW?
Map the path:
```
Source → [Transformer?] → Consumer(s)
```
- [ ] What writes to the source?
- [ ] What reads from the source?
- [ ] Are there intermediaries (caches, derived state)?

### 4. Where will STALENESS appear?
If you mutate the source:
- [ ] Which copies will become lies?
- [ ] How long until they know?
- [ ] What will the user see during this gap?

### 5. Where should REACTIVITY live?
Choose a pattern:
- [ ] **Push**: Mutations notify observers (event emitters, callbacks)
- [ ] **Pull**: Observers poll or re-fetch on trigger
- [ ] **Observable**: Observers subscribe to source changes (useLiveQuery, subscriptions)
- [ ] **Manual**: User must refresh (last resort, anti-pattern)

**Default preference:** Observable > Push > Pull > Manual

---

## The Truthfulness Checklist

For every feature, verify:

| Check | Question | Pass Criteria |
|-------|----------|---------------|
| **Immediate Reflection** | Does the UI update instantly when data changes? | No refresh needed. No delay > 100ms. |
| **Background Sync Visibility** | Can the user see when background processes complete? | Progress indicators. Completion toasts. Auto-refresh of affected views. |
| **Deletion Consistency** | When data is deleted, does it disappear EVERYWHERE? | No ghost data in charts, lists, or caches. |
| **Persistence Transparency** | Does the user know what's saved vs. ephemeral? | Clear distinction between session state and persistent data. |
| **Error Surfacing** | When something fails, does the UI show it? | No silent failures. Error states visible. |

---

## Integration Analysis Template

Use this template before creating a plan:

```markdown
## Integration Analysis: [Feature Name]

### Data Mapping
- **Source of Truth:** [location]
- **Copies/Caches:** [list components]
- **Flow:** Source → [intermediaries] → Consumers

### Staleness Risk
- **Mutation Points:** [list actions that change data]
- **Affected Observers:** [list components that will be stale]
- **Mitigation:** [chosen reactivity pattern]

### UI Truthfulness
- [ ] Changes reflect immediately
- [ ] Background updates are visible
- [ ] Deletions propagate everywhere
- [ ] Errors are surfaced

### Open Questions
- [any unresolved integration concerns]
```

---

## Red Flags - STOP and Investigate

- "I'll just update this one place, others will figure it out"
- "The UI will refresh when the user navigates away"
- "We can add reactivity later"
- "It works for now" (without testing the full system)
- ANY feature that touches data without answering the Five Wheres

---

## Integration Patterns (Reference)

### Pattern: Event-Driven Reactivity
When a mutation occurs, broadcast to all observers.

```typescript
// Service broadcasts
syncManager.notifyDataChanged(symbol);

// Consumer subscribes
useEffect(() => {
  const unsubscribe = syncManager.onDataMutation((symbol) => {
    if (symbol === currentSymbol) loadHistory();
  });
  return unsubscribe;
}, [currentSymbol]);
```

### Pattern: Observable Storage
Use database hooks that auto-update when data changes.

```typescript
// Dexie Live Query - component re-renders when DB changes
const stats = useLiveQuery(() => db.getGlobalStats(), []);
```

### Pattern: Single Source of Truth
Never let React state diverge from persistent storage.

```typescript
// BAD: Two sources
const [history, setHistory] = useState([]);
// history can diverge from db.getCandles()

// GOOD: DB is truth, state is projection
const history = useLiveQuery(() => db.getCandles(symbol, tf), [symbol, tf]);
```

---

## Handoff to Planning

Once you complete the Integration Analysis:
1. Include the analysis as a preamble to your implementation plan
2. Ensure each task in the plan respects the reactivity pattern chosen
3. Add verification steps that test UI truthfulness, not just function correctness

---

## Key Principles

1. **UI as Truth Mirror**: The frontend must reflect reality, not a cached approximation.
2. **Proactive Integration**: Design for system coherence BEFORE writing code.
3. **Observable by Default**: Prefer reactive data flow over manual refresh.
4. **Staleness is a Bug**: If data can become stale without the user knowing, it's broken.
5. **Transparency Builds Trust**: Users should always know what's happening.
