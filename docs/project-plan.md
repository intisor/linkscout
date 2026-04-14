# Project: LinkScout
**Description:** LinkedIn Network CRM Chrome extension (MV3) for one-click profile capture and local contact management.
**Owner:** Abdulawwal Intisor (Intitech)
**Visibility:** private

## Planning Baseline (PRD v1.0)
**Primary User:** Abdulawwal Intisor
**V1 Scope:** Manual one-profile capture, local dashboard, local-only storage, no backend
**V1 Non-Goals:** No bulk scraping, no cloud sync, no LinkedIn API, no outreach automation, no mobile support

## Strategic Pillars
**Pillar 1:** Capture reliability on real LinkedIn DOM changes.
**Pillar 2:** Zero-friction local CRM workflow in side panel.
**Pillar 3:** High-signal follow-up tooling for internships, freelance, and WUR goals.
**Pillar 4:** V2 mobile visibility through optional Notion sync.

## Execution Snapshot
**Completed:** M1 Setup, M2 Capture, M3 Storage, M4 Side Panel, M5 Dashboard, M6 Polish, M7 Seed Import, M8 V1 Advanced Utility Features, M9 V2 Notion Intelligence Features
**Current Iteration:** Post-M9 stabilization and data quality tuning
**Later Iterations:** Optional Notion sync hardening and automation refinements

## Milestone: M1 - Setup
**Due Date:** 2026-03-21
**Description:** Lock extension architecture, runtime packaging, and selector ownership baseline.

## Milestone: M2 - Capture
**Due Date:** 2026-03-27
**Description:** Reach stable extraction outcomes for profile identity, role, company, and location with fallback safety.

## Milestone: M3 - Storage
**Due Date:** 2026-03-31
**Description:** Guarantee schema consistency, duplicate handling, and timestamp integrity for all records.

## Milestone: M4 - Side Panel
**Due Date:** 2026-04-03
**Description:** Deliver reliable capture preview, save/update flow, and useful in-panel actions.

## Milestone: M5 - Dashboard
**Due Date:** 2026-04-08
**Description:** Meet responsiveness goals for search, filter, sort, and profile navigation at scale.

## Milestone: M6 - Polish
**Due Date:** 2026-04-14
**Description:** Close export, stats, and release-readiness checks for stable V1 usage.

## Milestone: M7 - Seed Import
**Due Date:** 2026-04-18
**Description:** Add optional source import path with validation and collision-aware behavior.

## Milestone: M8 - V1 Advanced Utility Features
**Due Date:** 2026-04-24
**Description:** Deliver local-only productivity features: memory lane, integrity check, outreach toolkit, intro tracker, contextual alerts, and WUR track.

## Milestone: M9 - V2 Notion Intelligence Features
**Due Date:** 2026-05-10
**Description:** Deliver Notion-powered daily prioritization and insight views after sync foundation is complete.

## Feature Scope Summary
**V1 Advanced Features:** Contact Memory Lane, Why Saved Integrity Check, Outreach Playbooks, Credibility Builder Log, Intro Request Tracker, They Posted Alert, Earning Potential Marker, Nigeria/Africa Radar, WUR Pipeline Track.
**V2 Post-Sync Features:** Follow-Up Radar, Company Timeline View, Weekly Wins Dashboard, Priority Queues, Opportunity Score, Domain Diversity Score.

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

## Reference Architecture Note
**Reference:** github.com/KartikayKaul/Yale3
**Usage Guidance:** Reuse selector-management and MV3 messaging patterns only.

## Yale3 Application Rules
**Rule 1:** Revalidate selectors against current LinkedIn DOM before each release.
**Rule 2:** Keep manual-trigger-only extraction behavior in V1.
**Rule 3:** Keep local-only persistence in V1; no silent cloud sync behavior.

## Document Role
**This file:** Strategy, scope, and milestone outcomes.
**Execution details:** Use docs/milestones.md as the single source for task-level planning and statuses.
