# Map Library Integration Example (Leaflet)

This example demonstrates integrating `Leaflet` using the Third-Party Integration framework.

## Constraint Discovery

### Data Format Requirements
- **Coordinate Order**: `[latitude, longitude]` (NOT `[x, y]`)
- **Bounds Format**: `[[south, west], [north, east]]`
- **GeoJSON**: Must follow RFC 7946 standard

### Lifecycle Constraints
- Map must initialize with a DOM element
- Tiles load asynchronously
- Layers must be added to map before interaction

### Performance Patterns
- Use `L.layerGroup()` for batch marker addition
- Debounce map move events
- Use canvas renderer for >1000 markers

## Helper Utilities

### Coordinate Transformation
```typescript
interface Point {
  x: number; // longitude
  y: number; // latitude
}

type LatLng = [number, number];

/**
 * Converts application {x, y} to Leaflet [lat, lng]
 * Leaflet uses [latitude, longitude] order
 */
export function toLeafletCoords(point: Point): LatLng {
  return [point.y, point.x];
}

/**
 * Converts Leaflet [lat, lng] to application {x, y}
 */
export function fromLeafletCoords(latLng: LatLng): Point {
  return { x: latLng[1], y: latLng[0] };
}
```

### Batch Marker Creation
```typescript
/**
 * Creates multiple markers efficiently
 */
export function createMarkerBatch(
  points: Point[],
  options: L.MarkerOptions = {}
): L.LayerGroup {
  const markers = points.map(point =>
    L.marker(toLeafletCoords(point), options)
  );
  return L.layerGroup(markers);
}
```

## Integration Tests

### Test Coordinate Conversion
```typescript
test('converts coordinates to Leaflet format', () => {
  const point = { x: -0.1275, y: 51.5074 }; // London
  const coords = toLeafletCoords(point);
  
  expect(coords).toEqual([51.5074, -0.1275]); // [lat, lng]
});

test('round-trips coordinate conversion', () => {
  const original = { x: 10.5, y: 20.3 };
  const converted = toLeafletCoords(original);
  const roundTrip = fromLeafletCoords(converted);
  
  expect(roundTrip).toEqual(original);
});
```

### Test via Library API
```typescript
test('map accepts converted coordinates', () => {
  const map = L.map(document.createElement('div'));
  const point = { x: -0.1, y: 51.5 };
  const marker = L.marker(toLeafletCoords(point));
  marker.addTo(map);
  
  // Verify via library API
  const latLng = marker.getLatLng();
  expect(latLng.lat).toBe(51.5);
  expect(latLng.lng).toBe(-0.1);
});
```

## Common Gotchas

1. **[lat, lng] vs {x, y}** - Leaflet uses array format with lat FIRST
2. **Async tile loading** - Wait for 'load' event before screenshot tests
3. **Memory leaks** - Must call `map.remove()` on cleanup
4. **Zoom limits** - Different tile providers have different min/max zoom

## Performance Tips

```typescript
// Use canvas renderer for many markers
const map = L.map('map', {
  renderer: L.canvas()
});

// Batch add markers
const markerGroup = createMarkerBatch(manyPoints);
markerGroup.addTo(map);

// Debounce map events
map.on('move', debounce(() => {
  updateVisibleMarkers();
}, 100));
```

## Research Strategy Used

1. **Context7**: `/leaflet/leaflet` - API reference
2. **Official Docs**: https://leafletjs.com/reference.html
3. **Common Issue**: Stack Overflow "leaflet marker wrong position" → coordinate order
