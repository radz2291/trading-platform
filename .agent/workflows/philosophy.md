# The Agilium Trade Philosophy

This document outlines the core intellectual and aesthetic principles that guide the development of this platform. These are the "First Principles" to consult when deciding on new features or UI shifts.

## 1. Professional Literalism
- **Principle**: The UI is a professional instrument, not a consumer social app.
- **Application**: Controls should look like physical switches or hardware readouts. If an element isn't interactive, it should be visually static. No unnecessary hover animations or "floating" effects.

## 2. Density is Clarity (The "Industrial" Look)
- **Principle**: High-density information, when properly aligned, is more efficient than "white space."
- **Application**: Use 10px-12px typography. Maintain tight, grid-based structures. A complex dashboard should look like a well-organized ledger or a system monitor, providing maximum insight at a single glance.

## 3. Structural Hierarchy Over Decorative Hierarchy
- **Principle**: Hierarchy is defined by physical structure (borders, dividers, grids) rather than visual effects (shadows, gradients, glows).
- **Application**: Use subtle `white/5` or `white/10` borders to separate modules. Keep the background surface (Mica/Black) pure and consistent. Avoid "card-based" layouts that float.

## 4. Stability as a Primary UX Value
- **Principle**: A professional tool must feel robust. Elements popping or shifting the layout during interaction are "structural failures."
- **Application**: Use `scrollbar-gutter: stable`. Standardize heights to prevent vertical jitter. Avoid transform-based animations that trigger sub-pixel recalculations.

## 5. Data-First Interaction
- **Principle**: Data is the actor; controls are the modifiers.
- **Application**: The data (charts, tables, stats) is shown first. Selection controls and purge/config buttons are placed below the data they modify. This creates a logical flow of "Observe -> Adjust."

## 6. Meaningful Color (The "Indicator" Rule)
- **Principle**: Color is for status, not for decoration.
- **Application**: Use the brand accent (`#C1B4FF`) only for active states, indicators, or highlights. Neutral grays and white opacities should do 90% of the work.

## 7. Precise Typography (The "Grid Fit")
- **Principle**: Numbers and labels must align perfectly to read as a technical tool.
- **Application**: Always use `tabular-nums` for data. Use sentence case for labels to keep the interface sounding professional yet approachable.

---
*Philosophy derived from the "Literal & Industrial" benchmark iterations - Jan 2026.*
