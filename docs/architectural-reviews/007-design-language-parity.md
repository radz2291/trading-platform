# Architectural Review 007: Design Language & Pro-Tool Parity (Revised)
**Status:** DESIGN LOCK-IN
**Category:** Aesthetic Identity & UI/UX
**Date:** 2026-01-18
**Benchmark:** Blackmagic Design - DaVinci Resolve Inspector

---

## 1. The Design Aspiration: "Literal & Industrial"
The user has confirmed that the **existing color palette and Surface treatment (Mica/Black) is correct**. The aspiration for parity with DaVinci Resolve is focused strictly on **structural elements** and **literal design logic**.

![DaVinci Resolve Benchmark](file:///C:/Users/RZ1/.gemini/antigravity/brain/5ffa4160-52d0-4ec3-afc3-c2b86c27bd2c/uploaded_image_1768747022394.png)

## 2. Structural Signatures (Preserving Core Colors)

| Element | Identity | Implementation Guide |
| :--- | :--- | :--- |
| **Grid Logic** | High-Density Verticality | Move from "Card" layouts to "Property List" layouts. No outer margins; items run edge-to-edge. |
| **Hierarchy** | Section Blocks | 1px horizontal dividers between groups (using existing `borderLight` token). |
| **Logic** | Literal Controls | Use "Power Switches" (small circular status dots) instead of web-style active/inactive labels. |
| **Inputs** | Boxed Wells | Numeric values should be encased in subtle "wells" to look like data-readings rather than editable text fields. |
| **Alignment** | Label-Value Pair | Strict vertical alignment: Labels on the left, values/controls on the right. |

## 3. The "Literal" Philosophy: Elements Over Color
A "Literal" design in our context means:
*   **PropertyRow Component:** A unified row component that handles a label on the left and a value/control on the right, separated by a 1px border.
*   **Vertical Consistency:** Removing any "floating" elements or complex tables. Every interaction is a row in a property list.
*   **Visual Precision:** Using fixed-width numbers and technical fonts (matching our current `Inter` config) to create a "Dashboard" feel.

## 4. Gap Analysis: Preserving Current Surface

### A. Surface Color (RETAINED)
*   **Benchmark Suggestion:** No background color changes. The current `#000000` and `mica` setup is locked in.

### B. Structural Shift (REQUIRED)
*   **The Pivot:** The current "Watchlist" uses large icons and relative spacing. 
*   **The Change:** Refactor symbols into "Property Rows" where the symbol name is the Label and the price/action is the Value. This mimics the Davinci Resolve "Zoom X / Y" layout.

## 5. Implementation Roadmap
1.  **Refactor `PropertyRow.tsx`**: Create the core "Literal" element used for both the Stats page and the Data Hub.
2.  **Section Dividers**: Implement the edge-to-edge 1px dividers seen in the benchmark.
3.  **Active Indicators**: Swap text-based "Syncing" statuses for the literal "Dot" indicators seen in the benchmark's "Power Switches."

---
*Documented by Antigravity*
