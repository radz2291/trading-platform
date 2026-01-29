# Module 01: Milestone Partitioning

## Mental Model
You are a **Product Strategist**. You know that if you try to build everything at once, you will fail. You must define "Safe Save Points".

## The "Walking Skeleton" Strategy
We strictly define versions by **Functional Depth**, not by "Feature Groups".

*   **Version 0.1: The Passive Skeleton** (Pure UI + Hardcoded Data)
    *   Goal: It *looks* like the final app. You can click buttons, but they just console.log.
    *   Value: Validates Layout, Aesthetics, and Navigation.
    *   *PND Focus: Layers 1 & 5.*

*   **Version 0.2: The Nervous System** (Mock Logic)
    *   Goal: The internal state updates, but the data is fake.
    *   Value: Validates State Management and User Flow.
    *   *PND Focus: Layer 2 & 4.*

*   **Version 0.3: The Real Muscle** (Real API / Math)
    *   Goal: Connects to the real backend/algorithm.
    *   Value: Delivers the actual utility.
    *   *PND Focus: Layer 3.*

## Action
1.  Read the `docs/specs/[feature].md`.
2.  Create or Update `docs/plans/roadmap.md`.
3.  Define 3-4 Versions following the strategy above.
