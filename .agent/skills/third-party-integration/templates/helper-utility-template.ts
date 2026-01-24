/**
 * Generic Helper Utility Template for Third-Party Library Integration
 * 
 * Use this template when you need to transform data between your application
 * format and a third-party library's required format.
 * 
 * WHEN TO CREATE A HELPER:
 * - You perform the same transformation >2 times
 * - The transformation has specific constraints (time alignment, coordinate order, etc.)
 * - The library's data format differs from your domain model
 */

/**
 * Transforms [YOUR_DATA_TYPE] to [LIBRARY_NAME] format
 * 
 * CONSTRAINT: [Explain the library's requirement]
 * Example: "Leaflet requires [lat, lng] order, but our system uses {x, y}"
 * 
 * @param data - Your application's data format
 * @returns Data in library's expected format
 * @see [Link to library docs explaining this constraint]
 */
export function to[LibraryName]Format(data: YourDataType): LibraryDataType {
    // Document WHY this transformation exists
    // Include library constraint that necessitates this

    return transformedData;
}

/**
 * EXAMPLE 1: Time Alignment for Chart Libraries
 */
export function alignToInterval(time: number, interval: number): number {
    // Many chart libraries require timestamps to align with data intervals
    // Example: lightweight-charts requires time % interval === 0
    return Math.floor(time / interval) * interval;
}

/**
 * EXAMPLE 2: Coordinate Transformation for Map Libraries
 */
interface Point { x: number; y: number; }
type LatLng = [number, number];

export function toLeafletCoords(point: Point): LatLng {
    // Leaflet uses [latitude, longitude] order
    // Our system uses {x: longitude, y: latitude}
    return [point.y, point.x];
}

/**
 * EXAMPLE 3: Data Normalization for Animation Libraries
 */
export function normalizeToRange(
    value: number,
    sourceMin: number,
    sourceMax: number,
    targetMin: number = 0,
    targetMax: number = 1
): number {
    // Animation libraries often require normalized values (0-1 range)
    // Example: GSAP easing functions expect 0-1 input
    const sourceRange = sourceMax - sourceMin;
    const targetRange = targetMax - targetMin;
    const normalized = (value - sourceMin) / sourceRange;
    return targetMin + normalized * targetRange;
}

/**
 * EXAMPLE 4: Batch Update for Performance
 */
export function batchUpdate<T, R>(
    items: T[],
    updateFn: (item: T) => R,
    batchSize: number = 100
): R[] {
    // Many libraries perform better with batch updates instead of individual calls
    // Example: D3.js, Chart.js benefit from batched data updates
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        const batchResults = batch.map(updateFn);
        results.push(...batchResults);
    }

    return results;
}

/**
 * PATTERN: Type-Safe Wrapper for Library Methods
 * 
 * Use this when a library has loose TypeScript definitions
 * and you want to enforce stricter types in your application
 */
export class TypeSafeLibraryWrapper {
    private library: any; // The actual library instance

    constructor(library: any) {
        this.library = library;
    }

    /**
     * Wraps library method with stricter types and validation
     */
    safeMethod(params: StrictParams): StrictResult {
        // Validate inputs against library constraints
        this.validateParams(params);

        // Transform to library format
        const libraryParams = this.toLibraryFormat(params);

        // Call library method
        const result = this.library.originalMethod(libraryParams);

        // Transform result back to application format
        return this.fromLibraryFormat(result);
    }

    private validateParams(params: StrictParams): void {
        // Add validation logic based on library constraints
    }

    private toLibraryFormat(params: StrictParams): any {
        // Transform application format → library format
    }

    private fromLibraryFormat(result: any): StrictResult {
        // Transform library format → application format
    }
}
