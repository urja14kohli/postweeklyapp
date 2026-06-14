---
name: Schedule Page Redesign
overview: 'Redesign Schedule into two clear modes: Calendar (scheduled + posted posts with IG links and preview) and Queue (posting rhythm / time-slot config with chat + controls). Move drafts to Plan page only. Add backend support for editable posting times and "move to drafts" when unscheduling.'
todos:
  - id: remove-schedule-tabs
    content: Remove Scheduled/Drafts/Posted tabs from Schedule.tsx; filter calendar to scheduled+published only
    status: pending
  - id: calendar-preview-links
    content: "Refactor ScheduleCalendar: visual states, universal IG link, scheduled actions (move to drafts / keep ready)"
    status: pending
  - id: posting-rhythm-panel
    content: Replace ScheduleQueue with PostingRhythmPanel (rhythm summary, next-up, slot list, no post filters)
    status: pending
  - id: brand-schedule-backend
    content: Add brand posting time fields, migration, PATCH brand API, wire into buildSchedule
    status: pending
  - id: parse-schedule-api
    content: Add POST /api/brands/:id/parse-posting-schedule LLM endpoint + frontend chat bar with confirm
    status: pending
  - id: plan-saved-section
    content: Add Saved for later section on Plan page; add parkedAt on Post; wire move-to-drafts flow
    status: pending
  - id: cleanup-dead-code
    content: Delete PlanCalendar/MiniCalendar, consolidate time labels, sync ?view=queue URL
    status: pending
isProject: false
---

# Schedule Page Redesign

## Problem

The current Schedule page mixes three unrelated concerns:

- **Status filtering** (Scheduled / Drafts / Posted tabs) on both Calendar and Queue
- **Content timeline** (what posts are going out) and **posting rhythm** (when the brand posts) in the same UI
- **Missing links** for published posts in Queue view; inconsistent preview/actions between views

```mermaid
flowchart LR
  subgraph today [Current - confusing]
    Tabs[Scheduled / Drafts / Posted]
    Cal[Calendar]
    Que[Queue]
    Tabs --> Cal
    Tabs --> Que
  end

  subgraph target [Target - clear]
    Cal2[Calendar: scheduled + posted posts]
    Que2[Queue: posting rhythm + slot editor]
    Plan[Plan: review + saved drafts]
  end
```

## Design principles (Apple-level UX)

| Surface                 | One job                  | Shows                                                                        |
| ----------------------- | ------------------------ | ---------------------------------------------------------------------------- |
| **Plan** (`/plan`)      | Create & review content  | `draft` posts in review stack; **Saved for later** section for parked posts  |
| **Schedule → Calendar** | See what's going live    | `scheduled` + `published` only; click → preview; IG link if posted           |
| **Schedule → Queue**    | Configure posting rhythm | Cadence summary, editable times, chat bar — **no post list, no status tabs** |

**Drafts definition (clear):** A post in `draft` status = not approved yet, or explicitly parked from schedule. Lives on Plan only. Schedule never shows drafts.

**Approved-but-not-queued** (`approved`) stays on Plan until user adds to queue — not on Schedule calendar.

---

## Phase 1 — Schedule information architecture (frontend)

### 1.1 Remove status tabs from Schedule

In [`src/pages/Schedule.tsx`](src/pages/Schedule.tsx):

- Delete `STATUS_TABS`, `activeTab`, and tab UI entirely
- Calendar and Queue become mode-specific; no shared filter bar

### 1.2 Calendar = unified post timeline

Refactor [`src/components/plan/ScheduleCalendar.tsx`](src/components/plan/ScheduleCalendar.tsx):

- Accept posts filtered to `scheduled` + `published` only (from hook)
- Visual distinction without tabs:
  - **Scheduled**: subtle blue ring on thumbnail
  - **Posted**: green check badge + external-link affordance on cell
- Preview panel (right rail) for every post:
  - **Published** → prominent **View on Instagram** button when `instagramPermalink` exists (already partially there; make consistent)
  - **Scheduled** → Post now, **Move to drafts**, preview caption (read-only or light edit)
- Remove draft-only UI from calendar (caption textarea for `draft` status) — drafts don't belong here

Update [`src/hooks/useSchedulePosts.ts`](src/hooks/useSchedulePosts.ts) + [`src/utils/schedule.ts`](src/utils/schedule.ts):

- Replace tab-based filtering with `getCalendarPosts(posts)` → `status in [scheduled, published]`
- Remove `ScheduleStatusTab`, `filterPostsByTab`, unused `slotsForTab`

### 1.3 Queue = posting rhythm (not post list)

Replace content of [`src/components/plan/ScheduleQueue.tsx`](src/components/plan/ScheduleQueue.tsx) with new **`PostingRhythmPanel`** component:

- **Rhythm summary card** at top: e.g. `5 posts/week · Mon–Fri · 11:00 AM`
- **Next up** mini-banner: next `scheduled` post (date + time + thumbnail) — single item, not a full timeline
- **Configured slots** list: readable rows like `Mon 11:00 AM`, `Tue 11:00 AM` … derived from brand frequency + times (not per-plan empty slot grid)
- **No** Scheduled/Drafts/Posted filters; **no** empty-slot cards for draft/approved posts

### 1.4 Unschedule → Move to drafts

In [`src/components/plan/PostActionDock.tsx`](src/components/plan/PostActionDock.tsx) scheduled state:

- Replace single **Remove** with two clear actions:
  - **Move to drafts** → `PATCH status: "draft"` (parks post on Plan)
  - **Remove from queue** → `PATCH status: "approved"` (keeps ready, off calendar)

Copy should be human: "Move to drafts" / "Keep ready" — not technical status names.

---

## Phase 2 — Editable posting times (backend + data)

### 2.1 Brand schedule fields

Add to [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) on `Brand`:

```prisma
postingMorningHour   Int @default(11)
postingMorningMinute Int @default(0)
postingEveningHour   Int @default(19)
postingEveningMinute Int @default(0)
```

Migration + expose in [`backend/src/types.ts`](backend/src/types.ts) `updateBrandSchema`.

### 2.2 Use brand times everywhere slots are built

Update slot generation in:

- [`backend/src/routes/plans.ts`](backend/src/routes/plans.ts) `buildSchedule()` — read brand times instead of hardcoded `DEFAULT_TIMES`
- [`src/utils/schedule.ts`](src/utils/schedule.ts) — accept brand times param; remove duplicated hardcoded labels in [`PostQueue.tsx`](src/components/plan/PostQueue.tsx)

**Rule:** Changing rhythm applies to **future batches and unfilled slots only**. Already-`scheduled` posts keep their `scheduledAt` unless user explicitly reschedules (out of scope for v1).

### 2.3 API

Extend `PATCH /api/brands/:id` in [`backend/src/routes/brands.ts`](backend/src/routes/brands.ts) to accept schedule fields.

Add `POST /api/brands/:id/parse-posting-schedule` — accepts `{ prompt: string }`, uses existing LLM (`generateText`) to return structured JSON:

```json
{
  "frequency": "daily",
  "morningHour": 4,
  "morningMinute": 0,
  "eveningHour": null
}
```

Frontend shows parsed result in a confirm chip before applying.

---

## Phase 3 — Queue slot editor UI (chat + controls)

New component [`src/components/plan/PostingRhythmPanel.tsx`](src/components/plan/PostingRhythmPanel.tsx):

**Structured controls (always visible):**

- Frequency selector (reuse existing `FREQUENCIES` values)
- Time picker(s): morning time; evening time when `twice_daily`
- Save button → `PATCH /api/brands/:id`

**Chat bar (sleek, reuse Recreate popover pattern from `PostActionDock`):**

- Single-line input anchored below rhythm card: e.g. `Once daily at 4 AM`
- Send → `POST parse-posting-schedule` → show inline confirmation: `Apply: Daily · 4:00 AM?` with **Apply** / **Cancel**
- On apply → PATCH brand → refresh rhythm summary

**Empty state:** If no scheduled posts yet, rhythm panel still works — it's about _when_ you post, not _what_.

---

## Phase 4 — Drafts on Plan page

In [`src/pages/Plan.tsx`](src/pages/Plan.tsx):

- Split active batch posts into:
  - **Review stack** (`PostStack`) — `draft` posts from current batch still in review
  - **Saved for later** collapsible section — `draft` posts user parked (same status, but filtered: e.g. posts with `queuedAt` previously set, or add optional `parkedAt` timestamp in Phase 2 migration for clarity)

Recommended: add `parkedAt DateTime?` on `Post` when moving from schedule → drafts, so Plan can distinguish "fresh AI draft" vs "saved from schedule".

Preview in Saved section: same `PostPreview` + `PostActionDock` (approve / recreate).

---

## Phase 5 — Cleanup

Delete dead code:

- [`src/components/plan/PlanCalendar.tsx`](src/components/plan/PlanCalendar.tsx)
- [`src/components/plan/MiniCalendar.tsx`](src/components/plan/MiniCalendar.tsx)

Consolidate duplicate time strings and align [`src/components/plan/PostQueue.tsx`](src/components/plan/PostQueue.tsx) (Dashboard widget) with shared `getTimeLabel(brand)`.

Sync URL state: `?view=queue` read/write in Schedule toggle for shareable links.

---

## Key files to change

| Area                | Files                                                                                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schedule page shell | [`src/pages/Schedule.tsx`](src/pages/Schedule.tsx)                                                                                                                                                                     |
| Calendar view       | [`src/components/plan/ScheduleCalendar.tsx`](src/components/plan/ScheduleCalendar.tsx)                                                                                                                                 |
| Queue → rhythm      | New `PostingRhythmPanel.tsx`, gut [`ScheduleQueue.tsx`](src/components/plan/ScheduleQueue.tsx)                                                                                                                         |
| Data hooks          | [`src/hooks/useSchedulePosts.ts`](src/hooks/useSchedulePosts.ts), [`src/utils/schedule.ts`](src/utils/schedule.ts)                                                                                                     |
| Actions             | [`src/components/plan/PostActionDock.tsx`](src/components/plan/PostActionDock.tsx)                                                                                                                                     |
| Plan drafts         | [`src/pages/Plan.tsx`](src/pages/Plan.tsx)                                                                                                                                                                             |
| Backend             | [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma), [`backend/src/routes/brands.ts`](backend/src/routes/brands.ts), [`backend/src/routes/plans.ts`](backend/src/routes/plans.ts), new parse-schedule route |

---

## User flows after redesign

```mermaid
sequenceDiagram
  participant User
  participant Plan
  participant Calendar
  participant Queue
  participant IG

  User->>Plan: Review AI post
  User->>Plan: Approve
  User->>Plan: Add to queue
  Plan->>Calendar: Post appears as scheduled
  User->>Calendar: Click post → preview
  alt Posted
    Calendar->>IG: View on Instagram link
  else Scheduled
    User->>Calendar: Move to drafts
    Calendar->>Plan: Post in Saved for later
  end
  User->>Queue: Type "once daily at 4am"
  Queue->>Queue: Confirm → update brand rhythm
```

---

## Out of scope (v1)

- Drag-and-drop reschedule on calendar (needs `scheduledAt` PATCH + conflict logic)
- Auto-publish cron (mentioned in Profile copy only)
- Multi-plan batch selector on Schedule (keep merged view; calendar shows rolling window)
