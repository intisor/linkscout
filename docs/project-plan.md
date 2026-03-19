# Project: LinkScout
**Description:** LinkedIn Network CRM Chrome extension (MV3) for one-click profile capture and local contact management.
**Owner:** Abdulawwal Intisor (Intitech)
**Visibility:** private

## Planning Baseline (PRD v1.0)
**Primary User:** Abdulawwal Intisor
**V1 Scope:** Manual one-profile capture, local dashboard, local-only storage, no backend
**V1 Non-Goals:** No bulk scraping, no cloud sync, no LinkedIn API, no outreach automation, no mobile support

## Milestone: M1 - Setup
**Due Date:** 2026-03-21
**Description:** Finalize MV3 structure, selector organization, and extension loading baseline.

### Task: Lock runtime file structure
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep runtime files isolated in extension/ with manifest, content, sidepanel, background, storage, and icons.

### Task: Centralize selector ownership
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Ensure all DOM selectors and fallback selector groups remain in selectors.js as the maintenance point.

### Task: Verify side panel compatibility
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Validate sidePanel behavior on target Chrome version and keep fallback plan documented.

## Milestone: M2 - Capture
**Due Date:** 2026-03-27
**Description:** Ensure content extraction meets FR-01 to FR-07 with robust fallback behavior.

### Task: Validate profile field extraction
**Priority:** High
**Complexity:** 4
**Assignee:** @intisor
**Description:** Confirm extraction of name, headline, company, location, profile URL, and role fallback from experience.

### Task: Enforce manual-trigger capture only
**Priority:** High
**Complexity:** 1
**Assignee:** @intisor
**Description:** Keep extraction event user-triggered to align with V1 constraints and risk mitigation.

### Task: Stabilize preview state handling
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Handle missing values gracefully and show reliable preview before save/update.

## Milestone: M3 - Storage
**Due Date:** 2026-03-31
**Description:** Complete reliable local persistence and schema consistency.

### Task: Validate contact schema integrity
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Preserve required fields, timestamps, tags, note limits, and update tracking in storage wrappers.

### Task: Enforce duplicate/update logic
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Match existing records by canonical profile URL/id and route to update prompt behavior.

### Task: Prepare export-safe data model
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep records export-ready for JSON/CSV workflows in later polish milestone.

## Milestone: M4 - Side Panel
**Due Date:** 2026-04-03
**Description:** Deliver complete side panel workflow for capture, tagging, notes, and save.

### Task: Capture-to-save flow hardening
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Ensure capture preview, tag selection, note entry, and save action are stable end-to-end.

### Task: Add quick navigation actions
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Keep actions for open profile and open company page accessible from preview/list.

### Task: Keep debug inspection tooling
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Maintain Inspect DOM Payload and copy tooling for selector debugging on LinkedIn DOM changes.

## Milestone: M5 - Dashboard
**Due Date:** 2026-04-08
**Description:** Reach dashboard performance and operability targets for 1,000+ contacts.

### Task: Optimize search/filter responsiveness
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Keep search and filter interactions near PRD target latency for realistic list sizes.

### Task: Implement sort options baseline
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Ensure sort by date saved, last visited, and A-Z is consistent.

### Task: Validate tag and stage workflows
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Confirm tag filters and company stage updates are reflected correctly in dashboard state.

## Milestone: M6 - Polish
**Due Date:** 2026-04-14
**Description:** Close remaining V1 requirements and release checks.

### Task: Finish duplicate/update UX
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Finalize update prompt behavior and reduce accidental duplicate saves.

### Task: Complete export and stats bar
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Implement JSON export baseline and stats summary for contact/tag totals.

### Task: Add release verification checklist
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Document regression checks for selectors, capture, storage, and side panel behavior.

## Milestone: M7 - Seed Import
**Due Date:** 2026-04-18
**Description:** Optional data seeding from existing network tracker source.

### Task: Define import mapping
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Map external tracker fields to LinkScout schema with validation and normalization rules.

### Task: Build dry-run import mode
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Preview import counts and collision handling before persisting records.

### Task: Add post-import validation report
**Priority:** Low
**Complexity:** 2
**Assignee:** @intisor
**Description:** Summarize inserted, updated, skipped, and invalid rows after import.

## Reference Architecture Note
**Reference:** github.com/KartikayKaul/Yale3
**Usage Guidance:** Use Yale3 as pattern inspiration for selector management and MV3 message flow, but keep LinkScout constraints (manual-only trigger, local-only storage, no bulk scraping) as non-negotiable implementation rules.

## Yale3 Application Rules
**Rule 1:** Reuse selector-centralization and MV3 message flow patterns only.
**Rule 2:** Do not copy selectors blindly; revalidate against live LinkedIn DOM.
**Rule 3:** Keep V1 guardrails unchanged: manual-trigger only, local-only storage, no bulk scraping.

## Milestone: M8 - V1 Advanced Utility Features
**Due Date:** 2026-04-24
**Description:** Implement high-value local features that improve follow-up quality and decision confidence.

### Task: Contact Memory Lane
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Show note history, tag changes, and stage updates whenever a saved profile is opened.

### Task: Why Saved Integrity Check
**Priority:** High
**Complexity:** 2
**Assignee:** @intisor
**Description:** Add dashboard badge for contacts missing notes/tags and open filtered cleanup view on click.

### Task: Outreach Playbooks
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Add local reusable templates for internship ask, freelance pitch, warm check-in, and no-response follow-up.

### Task: Credibility Builder Log
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Track public interactions per contact and surface interaction count on cards.

### Task: Intro Request Tracker
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Track bridge person, request status, and intro outcomes separately from direct follow-up.

### Task: They Posted Alert
**Priority:** Medium
**Complexity:** 4
**Assignee:** @intisor
**Description:** On manual visit only, detect new post since last visit and show snippet in side panel.

### Task: Earning Potential Marker
**Priority:** Medium
**Complexity:** 1
**Assignee:** @intisor
**Description:** Add binary marker per contact: Can pay now vs Long term play.

### Task: Nigeria/Africa Radar
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Flag contacts by location/company signals and show dedicated indicator on contact cards.

### Task: WUR Pipeline Track
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Add dedicated tag and filtered view for WUR-focused contacts.

## Milestone: M9 - V2 Notion Intelligence Features
**Due Date:** 2026-05-10
**Description:** Build mobile-visible intelligence views after Notion sync foundation is complete.

### Task: Follow-Up Radar
**Priority:** High
**Complexity:** 3
**Assignee:** @intisor
**Description:** Surface who to ping today based on stage and interaction age via Notion-synced view.

### Task: Company Timeline View
**Priority:** High
**Complexity:** 4
**Assignee:** @intisor
**Description:** Build per-company chronological event view using timestamped event model.

### Task: Weekly Wins Dashboard
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Generate weekly progress summary from synced activity metrics.

### Task: Priority Queues
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Maintain timestamp/metadata accuracy to drive Notion filtered queues.

### Task: Opportunity Score
**Priority:** Medium
**Complexity:** 3
**Assignee:** @intisor
**Description:** Add weighted scoring model using recency, role relevance, tags, and interaction count.

### Task: Domain Diversity Score
**Priority:** Medium
**Complexity:** 2
**Assignee:** @intisor
**Description:** Calculate domain composition metric and expose as Notion chart property.

## Permanently Cut Features
- Relationship Heat Map
- Warm Intro Finder
- Reconnect Nudges
- Pre-Outreach Brief Card
- Smart Note Prompts
- Swipe Triage Mode
- Seed-to-Action Pipeline
- Substack Connection

**Cut Rationale:** Unreliable data, scope creep, one-time utility, or blocked by platform/API constraints.
