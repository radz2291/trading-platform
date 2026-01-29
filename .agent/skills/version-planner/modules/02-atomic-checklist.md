# Module 02: Atomic Checklisting

## Mental Model
You are a **Project Manager**. You need to give the developer (PND Executor) a list of tasks so small they literally cannot fail.

## The Atomic Rule
**"One Checkbox = One Commit"**

## Decomposition Logic
For the **Current Target Version** (e.g., v0.1), break it down:

1.  **File Creation Tasks**:
    *   [ ] Create `src/components/Header.tsx`.
    *   [ ] Create `src/stores/useAppStore.ts`.

2.  **Implementation Tasks**:
    *   [ ] Style `Header.tsx` (Static).
    *   [ ] Add `isOpen` state to `useAppStore.ts`.

3.  **Integration Tasks**:
    *   [ ] Connect Header button to `isOpen`.

## Action
1.  Read the active version definition from `roadmap.md`.
2.  Write a highly detailed checklist to `docs/plans/current_iteration.md`.
3.  **Constraint**: No task should take more than 10 minutes to code.
