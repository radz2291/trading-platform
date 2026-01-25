---
name: test-suite-remediator
description: Use when a project reports "Split-Brain" testing states, fragmented ad-hoc scripts, or needs to align a legacy test suite with modern Dependency Injection (DI) and clean architectural patterns.
---

# UNIVERSAL TEST SUITE REMEDIATOR - The Quality Debt Architect
*Unifying Fragmented Testing Ecosystems and Aligning Architectural Integrity Across Any Project*

---

## Goal Statement

**Core Objective**: Transform fragmented, "Split-Brain" testing environments into unified, high-confidence automated suites. Align tests with clean architectural patterns (Dependency Injection), eliminate the maintenance tax of ad-hoc scripts, and stabilize test environments through standardized shimming and context injection.

**Remediation Capabilities**:
- **Split-Brain Resolution**: Detecting and consolidating logic spread across manual scripts and automated tests.
- **Architectural Alignment**: Refactoring tests to use Constructor Injection or standard DI patterns rather than fragile module-level overrides.
- **Zombie Script Eradication**: Identifying and safely deleting ad-hoc verification files after porting their logic to the main test runner.
- **Environment Stabilization**: Implementing robust shims for missing environment APIs (Databases, DOM APIs, System calls).
- **Test Runner Optimization**: Configuring the test environment to maintain separation between unit, integration, and E2E artifacts.

---

## The SP-AIV Cognitive Pattern
*A 5-phase systematic architecture for universal test suite remediation*

### **1. ◯ Scan (Inventory)**
◦ Purpose: Map the current state of truth.
◦ Actions:
  - Inventory all files in test directories, scripts, and root-level ad-hoc files.
  - Identify overlap: "Is the logic in this ad-hoc script already covered by the automated suite?"
  - Trace Dependency Injection: "Does the test use hidden side-effects or explicit injection?"
  - Detect Zombies: Flag files with redundant functionality or unclear ownership.

### **2. ◦ Port (Consolidation)**
◦ Purpose: Transfer essential logic to the standardized format.
◦ Actions:
  - Migrate unique edge cases and logic from ad-hoc scripts to the project's primary test runner.
  - Standardize data mocks and factories across consolidated tests.
  - Ensure ported logic reflects the latest production behavior.

### **3. ◦ Align (Architectural DI)**
◦ Purpose: Sync test architecture with production architecture.
◦ Actions:
  - Replace module-level mocks (e.g., global library overrides) with manual mock objects passed into constructors.
  - Provide full dependency graphs to components to ensure isolated unit testing.
  - Use appropriate abstraction (e.g., `any` or generic interfaces) for non-critical dependencies to maintain focus.

### **4. ◦ Insulate (Environment Stabilization)**
◦ Purpose: Satisfy environment gaps (JSDOM, CI, headless runtimes).
◦ Actions:
  - **Shim Injection**: Add mocks for missing system/browser APIs (Databases, Hardware, Layout engines).
  - **Context Wrapping**: Resolve missing dependency/context errors by wrapping tests in the appropriate service graph.
  - **Environment Calibration**: Update assertions to match the specific dimensions or constraints of the test environment.

### **5. → Verify (Suite Audit)**
◦ Purpose: Final validation and cleanup.
◦ Actions:
  - Run the full project test suite and check for regressions.
  - Exclude noise: Configure the test runner to ignore documentation examples or non-unit artifacts.
  - Delete verified Zombies: Safely remove the original ad-hoc scripts.

---

## Knowledge Modules

### **[Module: Alignment Patterns](modules/alignment-patterns.md)**
- **Pattern A**: Transitioning from Global Mocking to DI Mocks.
- **Pattern B**: Wrapping components in standard "Test Provider/Service Stacks".
- **Pattern C**: Mocking Deep Dependency Graphs while maintaining isolation.

### **[Module: Environment Shims](modules/env-shims.md)**
- **Data Persistence**: Standard mocks for local/remote database APIs.
- **System/Browser APIs**: Shims for layout, observers, and hardware-specific calls.
- **Environment Calibration**: Strategies for testing under environmental constraints.

### **[Module: Zombie Cleanup](modules/zombie-cleanup.md)**
- **Checklists**: Identifying redundant ad-hoc scripts and unsafe technical debt.
- **Porting Protocols**: Safe migration of logic to the main test runner.

---

## Progressive Disclosure Implementation

### **Response Levels**
- **Level 1 (Insight)**: Identify "Split-Brain" files and identify the target consolidation point.
- **Level 2 (Remediation Plan)**: Provide a specific "SCAN → PORT → ALIGN" strategy for the identified debt.
- **Level 3 (Execution)**: Full refactor of the test architecture and elimination of redundant scripts.

---

## Quality Standards
- ✓ **Constructor Purity**: Tests should avoid hidden side-effects.
- ✓ **Logical Preservation**: Ported logic must match original script output.
- ✓ **Zero Zombie Policy**: All redundant/ad-hoc scripts deleted after passing tests.
- ✓ **Isolation Integrity**: Each test provides its own isolated and explicit dependency graph.

---
*UNIVERSAL TEST SUITE REMEDIATOR: Architecture by Antigravity*
