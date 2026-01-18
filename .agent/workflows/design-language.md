# Literal & Industrial Design System: agiliumtrade.ai

This document defines the "Literal & Industrial" design language for the Agilium Trade Platform. All future UI components must adhere strictly to these principles to maintain a professional, high-density, and consistent aesthetic.

## 1. Core Philosophy
- **Literal**: Controls should look and behave like physical or professional technical equipment. Avoid "soft" or "web-standard" abstractions.
- **Industrial**: Precise, dense, and high-information layout. Use sharp corners (rounded-sm at most), thin borders, and grid-based structures.
- **No Fluff**: No hover effects on non-interactive elements. No generic "blue" or "red" unless they are status indicators.
- **Integrated Surfaces**: Interactive content should feel nested within its parent, not floating above it (minimal use of shadows or distinct background shifts).

## 2. Typography & Colors
Standardizing on white opacities over the core Mica/Black surface.

| Element | Size | Weight | Color | Features |
| :--- | :--- | :--- | :--- | :--- |
| **Section Titles** | 12px | Normal | `#C1B4FF` | Sentence Case, No dots/icons |
| **Primary Data** | 11px | Normal | `white/80` | Asset names, Primary values |
| **Metadata Labels** | 10px | Medium | `white/30` | Table headers, Grid labels |
| **Numeric Data** | 11px | Normal | `white/80` | Always use `tabular-nums` |
| **Secondary Info** | 10px | Normal | `white/40` | Date ranges, subtitle stats |
| **Action Labels** | 11px | Normal | `white/60` | Button text, Select options |

## 3. Structural Patterns

### Grid Monitors (Systems Monitoring)
- Used for high-level status (Storage Health, Sync Status).
- Structure: 2x2 grid inside a `border-white/10` container with `rounded-sm`.
- Padding: `p-3` for each quadrant.
- Alignment: Label on top (`10px white/30 font-medium`), value below (`11px white/80`).

### High-Density Tables (Data Indexing)
- Used for symbol lists and timeframe data.
- Header: `grid` with matching column widths, `h-7`, `bg-white/[0.02]` (Optional), `border-y border-white/10`.
- Rows: `h-8`, `border-b border-white/[0.02]`.
- Padding: Standard horizontal offset is `px-5` (or `px-3` inside nested containers), matching a consistent vertical axis.

### Alignment Logic
- **Right Gutter**: All interactive right-side elements (Toggles, Sync Icons, Action Buttons) must align to a consistent vertical line (usually a `pr-5` or `pr-3` gutter).

## 4. UI Components

### Toggle Switches
- **Background**: Fixed `bg-white/10` (no change on state change).
- **Thumb**: Brand Color `#C1B4FF` when Active, `white/60` when Inactive.
- **Motion**: `transition-all`, horizontal slide.

### Action Buttons (Secondary)
- **Style**: Standard rectangle, `rounded-sm`.
- **Colors**: `bg-white/5` background, `border-white/10`.
- **Hover**: `bg-white/10`, text moves to `white/100`.
- **Case**: Always use Sentence Case (e.g., "Add Symbol").

### Select Dropdowns
- **Style**: `bg-black/40`, `border-white/10`, `rounded-sm`.
- **Interact**: `cursor-pointer`, focused border `border-[#C1B4FF]/40`.

## 5. Layout Stability & Motion
- **No Cumulative Layout Shift (CLS)**: Always use `scrollbar-gutter: stable` on containers with dynamic scrolling (like the Sidebar).
- **Anti-Animation**: Avoid "slide-in" or "transform" animations on expanded content. Use simple `opacity` (fade-in) or instant reveals. Transforms cause sub-pixel rendering shifts that move the parent containers.
- **Fixed Heights**: Key interactive rows (Symbols, Add Button) should have a standardized height (e.g., `h-8` or `32px`) to prevent vertical jitter during expansion.

## 6. Interaction Logic
- **Keyboard First**: Any search or modal input must support `Escape` to cancel/close.
- **Iconography**: Use icons sparingly. When used (like 'X' for cancel), they should be simple, high-contrast, and vertically centered within the interactive hit-box.
- **Visual Feedback**: Interactive symbol rows should use a subtle `hover:bg-white/[0.02]` (2% opacity) to indicate clickability without changing the core surface color.
- **Toggle Behavior**: Toggles are "binary indicators." Only the thumb changes color; the track remains part of the industrial background.

---
*Reference Implementation: `components/DataReadinessHub.tsx`, `components/SyncStatusIndicator.tsx`, `index.css`*
