# Cleanup Checklists: Zombie File Eradication

Use this checklist to identify and safely remove technical debt from the project's testing directories.

## 1. Identification (The "Zombie" Score)
A file is a candidate for deletion if it has a high score (>3):

- [ ] File extension is not consistent with the automated suite (Score: 2)
- [ ] No formal test runner blocks (e.g., `test`, `describe`) (Score: 2)
- [ ] Logic mirrors a newer automated test file (Score: 1)
- [ ] File contains ad-hoc logging rather than formal assertions (Score: 1)
- [ ] File has "temp", "check", or "debug" in the name (Score: 1)

## 2. Porting Protocol (Zero Data Loss)
Before deleting a "Zombie" (e.g., `scripts/manual_check.ts`):

1. **Audit**: Read the script and identify the specific requirement or edge case it verifies.
2. **Locate**: Find the corresponding unit/integration test file (e.g., `tests/unit/Component.test.ts`).
3. **Inject**: Create a new test case in the automated suite with a descriptive name.
4. **Compare**: Run the automated test and verify it matches the "Zombie" output logic.

## 3. Safe Deletion
Once logic is ported and verified:

```bash
# Recommended command to ensure clean removal
rm [filename] 
```

**Warning**: Never delete files if they contain one-off data generators, complex configuration, or seeds that have not yet been migrated to the project's shared mock directory.
