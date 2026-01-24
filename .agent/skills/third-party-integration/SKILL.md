---
name: third-party-integration
description: Framework for integrating external libraries with constraint discovery, helper utilities, and testing strategies. Use when integrating any third-party library (charts, maps, video, animations, UI components) or debugging integration issues.
---

# Third-Party Library Integration Patterns

## When to use this skill
- Integrating a new third-party library (charts, maps, video players, animation libraries)
- Debugging why library methods aren't working as expected
- Creating helper utilities for data transformation
- Writing tests for third-party library integrations
- Discovering library constraints and gotchas

## Core Principle

> Every third-party library is a **mini-DSL** (Domain-Specific Language) with its own data model, lifecycle, and constraints. Your job is to **discover**, **adapt**, and **test** against its contract.

## Integration Workflow

### 1. Constraint Discovery
Before writing any code, ask:

```markdown
What are the library's:
- [ ] Data format requirements? (timestamps, coordinates, IDs, ordering)
- [ ] Lifecycle constraints? (when can methods be called?)
- [ ] Update patterns? (batch vs. individual, sync vs. async)
- [ ] State management? (how does it track changes?)
- [ ] Performance requirements? (debouncing, throttling, batching)
```

**How to discover:**
1. **Context7 first** (if library available): `mcp_context7_get-library-docs`
2. **Type definitions**: `node_modules/[library]/dist/types.d.ts`
3. **Existing codebase patterns**: `grep_search` for library usage
4. **Official docs**: `read_url_content` on library website

### 2. Create Helper Utilities
**Rule:** If you transform data >2 times, extract a helper function.

**Template:**
```typescript
/**
 * Adapts [source format] to [library format]
 * @see [Link to library constraint docs]
 */
function to[Library]Format(data: SourceType): LibraryType {
  // Document WHY this transformation exists
  // Example: "Leaflet requires [lat, lng], we use {x, y}"
  return transformedData;
}
```

**Common patterns:**
- `alignToInterval(value, interval)` - Time-based libraries
- `toLibraryCoords(point)` - Map libraries  
- `normalizeRange(value, min, max)` - Animation/slider libraries
- `batchUpdate(items, updateFn)` - Libraries with batch APIs

### 3. Testing Strategy

**Decision Matrix:**

| Library Provides | Test Via | Example |
|------------------|----------|---------|
| **Public API** | Query the API | `chart.getMarkers()` |
| **DOM Output** | DOM assertions | `expect(el).toHaveAttribute('data-marker-id')` |
| **Visual State** | Screenshot comparison | Visual regression tests |
| **Events** | Event listeners | `await waitFor(() => eventFired)` |
| **Callbacks** | Spy functions | `const spy = jest.fn()` |

**Anti-Pattern:** Testing via side effects (console logs, file changes)

**Golden Rule:**
> Test the **contract**, not the **implementation**

### 4. Integration Checklist

```markdown
- [ ] Read library's data format requirements
- [ ] Identify constraint patterns (time, coordinates, IDs)
- [ ] Create helper utilities for transformations
- [ ] Add library API queries to tests (not just DOM)
- [ ] Document library-specific gotchas in code comments
- [ ] Create integration test utilities if >3 tests
```

---

## Knowledge Gap Resolution Protocol

### Decision Tree

```
Knowledge Gap Detected
    ↓
Is library in Context7?
    ├─ YES → Use Context7 MCP (authoritative)
    └─ NO  → What type of knowledge?
              ├─ API/Config       → Official Docs (read_url_content)
              ├─ Common Gotchas   → Web Search + Stack Overflow
              ├─ Integration      → Codebase Search (grep_search)
              └─ Deep Internals   → Read Source Code (node_modules)
```

### Research Strategy Matrix

| Knowledge Need | Primary Method | Tools |
|----------------|----------------|-------|
| API Reference | Context7 → Docs | `mcp_context7_get-library-docs` |
| Common Gotchas | Web Search | `search_web("[library] [issue]")` |
| Project Patterns | Codebase Search | `grep_search`, `view_file` |
| Type Definitions | Source Code | `view_file` on `node_modules/.../types.d.ts` |
| Performance Tips | Docs → Blogs | `read_url_content` |
| Breaking Changes | GitHub/Changelog | `search_web` or `read_url_content` |

### Context7 Best Practices

**Good Query (Specific):**
```typescript
mcp_context7_get-library-docs({
  libraryID: "/tradingview/lightweight-charts",
  topic: "markers API and time alignment requirements",
  tokens: 3000
})
```

**Bad Query (Too Vague):**
```typescript
mcp_context7_get-library-docs({
  libraryID: "/tradingview/lightweight-charts",
  topic: "charts"  // Too generic
})
```

### Web Search Query Patterns

```bash
# For gotchas
"[library] [feature] not working"
"[library] [feature] common mistakes"

# For patterns
"[library] best practices [feature]"
"how to [action] with [library]"

# For debugging
"[exact error message] [library]"
```

---

## Universal Examples

### Example 1: Chart Library (lightweight-charts)
**Constraint:** Time must align to candle intervals

```typescript
import { TF_SECONDS } from '../services/ReplayEngine';

function alignToTimeframe(time: number, timeframe: Timeframe): number {
  const interval = TF_SECONDS[timeframe];
  return Math.floor(time / interval) * interval;
}

// Usage
const markerTime = alignToTimeframe(trade.entryTime, '1h');
chart.setMarkers([{ time: markerTime, ... }]);
```

**Test:**
```typescript
test('markers align to timeframe intervals', () => {
  const chart = createChart();
  chart.setMarkers([{ time: alignToTimeframe(1234567890, '1m'), ... }]);
  
  // Test via library API, not DOM
  const markers = chart.getMarkers();
  expect(markers[0].time % 60).toBe(0); // Aligned to 1min
});
```

### Example 2: Map Library (Leaflet)
**Constraint:** Coordinates are `[lat, lng]`, not `{x, y}`

```typescript
interface Point { x: number; y: number; }

function toLeafletCoords(point: Point): [number, number] {
  // Leaflet requires [latitude, longitude] order
  // Our system uses {x: longitude, y: latitude}
  return [point.y, point.x];
}

// Usage
const marker = L.marker(toLeafletCoords(userPoint));
```

**Test:**
```typescript
test('coordinates convert to Leaflet format', () => {
  const map = L.map('map');
  const marker = L.marker(toLeafletCoords({ x: -0.1, y: 51.5 }));
  
  // Test via library API
  const latLng = marker.getLatLng();
  expect(latLng.lat).toBe(51.5);
  expect(latLng.lng).toBe(-0.1);
});
```

### Example 3: Video Player (video.js)
**Constraint:** Time in seconds, aligned to keyframes

```typescript
function alignToKeyframe(time: number, fps: number): number {
  const frameInterval = 1 / fps;
  return Math.floor(time / frameInterval) * frameInterval;
}

// Usage
player.currentTime(alignToKeyframe(timeMs / 1000, 30));
```

---

## Resources

- [Helper Utility Template](templates/helper-utility-template.ts) - Copy-paste template
- [Integration Test Template](templates/integration-test-template.ts) - Testing patterns
- [Examples Directory](examples/) - Real-world integrations

## Common Gotchas

1. **Time Misalignment**: Charts, video players need time aligned to intervals
2. **Coordinate Order**: Maps often use `[lat, lng]` vs. `{x, y}`
3. **Batch Updates**: Many libraries have batch APIs for performance
4. **Lifecycle Timing**: Some methods only work after initialization
5. **Data Type Mismatches**: Libraries expect specific primitives (number vs. string)

---

## When to Escalate to User

Ask the user when:
- Multiple valid integration approaches exist
- Performance tradeoffs require domain knowledge
- Library has breaking changes between versions
- Project-specific constraints conflict with library patterns
