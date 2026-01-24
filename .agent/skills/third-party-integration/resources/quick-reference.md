# Third-Party Integration: Quick Reference

## Research Tool Decision Tree

```
Knowledge Gap?
├─ Library in Context7? → Use Context7 MCP
├─ API/Configuration? → Official Docs
├─ Common gotcha? → Web Search + Stack Overflow
├─ Project pattern? → Codebase grep_search
└─ Type definition? → Read node_modules source
```

## Common Library Patterns

| Library Type | Typical Constraint | Helper Pattern |
|--------------|-------------------|----------------|
| **Charts** | Time alignment | `alignToInterval(time, interval)` |
| **Maps** | Coord order [lat,lng] | `toMapCoords({x,y})` |
| **Video** | Time in seconds | `msToSeconds(ms)` |
| **Animation** | Normalized range [0,1] | `normalizeToRange(val, min, max)` |
| **3D Graphics** | Right-hand coords | `toThreeJSCoords(point)` |

## Testing Strategy Quick Ref

| Test | Method | Example |
|------|--------|---------|
| ✅ Good | Library API | `chart.getMarkers()` |
| ✅ Good | DOM assertions | `data-testid="marker-123"` |
| ✅ Good | Event listeners | `await waitFor(() => fired)` |
| ❌ Avoid | Console logs | `expect(logs).toContain(...)` |
| ❌ Avoid | Implementation | Testing internals |

## Integration Checklist

```markdown
- [ ] Read library's data format requirements
- [ ] Check Context7 for library docs
- [ ] Search codebase for existing patterns  
- [ ] Create helper for data transformations
- [ ] Test via library API, not side effects
- [ ] Document constraints in code comments
```

## Common Gotchas

1. **Time Units**: Charts/video often need seconds, not ms
2. **Coordinate Order**: Maps use [lat, lng], graphics use [x, y, z]
3. **Batch vs Individual**: Performance libraries prefer batching
4. **Lifecycle**: Some methods only work after initialization
5. **Cleanup**: Many libraries need explicit `.destroy()` / `.remove()`
