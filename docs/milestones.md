# Project: LinkScout
**Description:** PRD-aligned milestone tracker for V1 build execution and V2 readiness.
**Owner:** Abdulawwal Intisor
**Visibility:** private

## Execution Scope
**Purpose:** This file is the task-level execution tracker.
**Strategy Source:** docs/project-plan.md

## Iteration Status
**Completed:** M1 Setup, M2 Capture, M3 Storage, M4 Side Panel, M5 Dashboard, M6 Polish, M7 Seed Import, M8 V1 Advanced Utility Features, M9 V2 Notion Intelligence Features
**Next Up:** Stabilization and quality sweeps

## Milestone: M1 - Setup
**Due Date:** 2026-03-21
**Status:** Completed
**PRD Deliverable:** Manifest, folder structure, selectors baseline

### Task: Runtime packaging under extension/
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep extension runtime isolated for reliable load-unpacked workflow.

### Task: Selector ownership in selectors.js
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep selector updates centralized to reduce DOM-change maintenance cost.

## Milestone: M2 - Capture
**Due Date:** 2026-03-27
**Status:** Completed
**PRD Deliverable:** content.js extracts required profile fields correctly

### Task: FR-01/FR-02 validation pass
**Priority:** High
**Complexity:** 4
**Assignee:** @intisor
**Description:** Verify profile URL detection and extraction quality across diverse LinkedIn layouts.

### Task: FR-03 compliance check
**Priority:** High
**Complexity:** 1
**Assignee:** @intisor
**Description:** Confirm extraction is manual-trigger only and no autonomous background scraping exists.

### Task: FR-05/FR-07 hardening
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Improve graceful fallback values and recent experience role/company fallback behavior.

## Milestone: M3 - Storage
**Due Date:** 2026-03-31
**Status:** Completed
**PRD Deliverable:** storage.js CRUD + schema integrity

### Task: FR-06 duplicate/update workflow
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ensure deterministic detection of existing contact entries and safe update paths.

### Task: FR-10/FR-11 note constraints
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Maintain note-length limits and editable notes after initial save.

### Task: Timestamp consistency
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep saved_at, updated_at, and last_visited consistently maintained on write operations.

## Milestone: M4 - Side Panel
**Due Date:** 2026-04-03
**Status:** Completed
**PRD Deliverable:** Side panel preview, save flow, and dashboard rendering baseline

### Task: FR-04 preview confidence
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Ensure extracted profile preview is stable before save and supports update prompts.

### Task: FR-16 list rendering stability
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep contact list rendering resilient with empty states and large list behavior.

### Task: Debug instrumentation retention
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Preserve Inspect DOM Payload and copy tools for rapid extraction diagnostics.

## Milestone: M5 - Dashboard
**Due Date:** 2026-04-08
**Status:** Completed
**PRD Deliverable:** Search/filter/sort/open-profile behavior complete

### Task: FR-17 real-time search
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep search responsive for name, company, and role at target contact volume.

### Task: FR-18 tag filtering
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Ensure fixed tag categories filter correctly and can be combined with search.

### Task: FR-19/FR-20 sort and open
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Finalize sort modes and ensure open-profile action remains one click.

## Milestone: M6 - Polish
**Due Date:** 2026-04-14
**Status:** Completed
**PRD Deliverable:** Duplicate UX, export, and stats finalization

### Task: FR-21 stats bar
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Add total contacts and per-tag counters with stable rendering.

### Task: FR-22 export baseline
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Deliver single-click JSON export and prepare CSV follow-up task.

### Task: Release readiness sweep
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Re-verify selector drift handling, update flow, and storage resilience before release.

## Milestone: M7 - Seed Import
**Due Date:** 2026-04-18
**Status:** Completed
**PRD Deliverable:** Bulk import from existing network tracker source

### Task: Define source-to-schema contract
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Normalize imported records into LinkScout schema with validation rules.
**Status:** Completed

### Task: Add conflict policy
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Decide update/skip/merge behavior when imported profiles already exist.
**Status:** Completed

### Task: Create import audit summary
**Priority:** Low
**Complexity:** 1
**Assignee:** @intisor
**Description:** Report inserted, updated, skipped, and failed entries after seed import.
**Status:** Completed

## Milestone: M8 - V1 Advanced Utility Features
**Due Date:** 2026-04-24
**Status:** Completed
**PRD Deliverable:** Local-only productivity features for follow-up quality and relationship context

### Task: Deliver Memory Lane + Integrity Check
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ship contact history view plus missing-note/tag cleanup signal in dashboard.
**Status:** Completed

### Task: Deliver Outreach Toolkit
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ship outreach playbooks, intro request tracker, and earning potential marker.
**Status:** Completed

### Task: Deliver Context Signals
**Priority:** Medium
**Complexity:** 4
**Assignee:** @intisor
**Description:** Ship credibility log, they-posted alert (manual-visit only), radar flag, and WUR track.
**Status:** Completed

## Milestone: M9 - V2 Notion Intelligence Features
**Due Date:** 2026-05-10
**Status:** Completed
**PRD Deliverable:** Notion-powered daily prioritization and insight views after sync foundation

### Task: Follow-up and queue views
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ship Follow-Up Radar and Priority Queues powered by accurate timestamps.
**Status:** Completed

### Task: Company and weekly insights
**Priority:** Medium
**Complexity:** 4
**Assignee:** @intisor
**Description:** Ship Company Timeline View and Weekly Wins from synced event data.
**Status:** Completed

### Task: Scoring metrics
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ship Opportunity Score and Domain Diversity Score after dataset quality threshold.
**Status:** Completed

## V2 Preview (PRD Section 9)
**Status:** Deferred
**Scope:** Optional Notion sync with token + database settings, create/update syncing, retry queue, and sync status.
