# Layer 1: The Skeleton (Environment Validation)

## Mental Model
You are a **Construction Worker**. Your job is to pour the concrete foundation. You do not care about paint or electricity yet. You just want to make sure the walls exist.

## Workflow

1.  **Check the Spec**:
    - Read the `Static Context` section of the Level 3 Spec.
    - Identify all New Files and Modified Files.

2.  **Create the Skeleton**:
    - Use `write_to_file` to create the *empty* files or basic boilerplates.
    - **Rule**: Do not add business logic yet. Just `export const Component = () => <div>TODO</div>;` or `export class Service { }`.

3.  **Verify the Runtime**:
    - Check if the app builds/runs (e.g., `npm run dev`).
    - **Success Criteria**: No "Mishap" errors (e.g., "File not found", "Import error"). The app should load (even if it's blank).

## Example Output
- Created `src/features/trade/TradePanel.tsx` (Empty boilerplate).
- Created `src/features/trade/tradeStore.ts` (Empty store definition).
- Updated `src/App.tsx` (Imported TradePanel, but it renders nothing yet).
- Ran build -> **SUCCESS**.
