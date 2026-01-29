# Tech Stack & Implementation Patterns

## Core Stack
- **Framework**: Vite + React (TypeScript)
- **Styling**: Tailwind CSS (Utility-first with custom industrial tokens)
- **Icons**: Lucide React (Minimalist, stroke-based)
- **Storage**: Dexie.js (IndexedDB wrapper for high-performance local data)
- **Data Hooks**: `dexie-react-hooks` (For real-time UI updates)
- **API**: MetaAPI (For historical and real-time market data)

## Implementation Patterns

### 1. Literal & Industrial Aesthetic
- **Property List Layouts**: Use grid-based structures for data display instead of cards.
- **Sharp Geometry**: Standardize on `rounded-sm` (2px) for all corners to maintain a technical feel.
- **High Information Density**: Prioritize data visibility with small, precise typography (10px-11px).

### 2. Layout Stability
- **Scrollbar Gutter**: Always use `scrollbar-gutter: stable` to prevent horizontal shifts when scrollbars appear.
- **Anti-Animation**: Avoid `transform` or `slide-in` animations on expanded content to prevent sub-pixel rendering artifacts. Use simple `opacity` fades or instant reveals.
- **Fixed Row Heights**: Standardize interactive rows to `h-8` (32px) for vertical consistency.

### 3. Data-First Presentation
- **Hierarchy**: Display data (tables, charts) first, followed by associated controls (sync, purge).
- **Status Indicators**: Use literal status dots (Ready/Active/Error) with pulsing animations for active background tasks.

### 4. Typography Standards
- **Tabular Numbers**: Always use `tabular-nums` for numeric data to ensure perfect vertical alignment in tables.
- **Sentence Case**: Use Sentence case for labels and buttons (e.g., "Add Symbol") to maintain a professional yet modern tone.
