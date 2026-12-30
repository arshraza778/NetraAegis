# Visual Intelligence — Frontend

AI CCTV Visual Intelligence Platform web client.

**Stack:** React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide React · React Router 7

## Scripts

| Command           | Purpose                                   |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the dev server (http://localhost:5173) |
| `npm run build`   | Type-check and build for production (`dist/`) |
| `npm run preview` | Serve the production build locally        |
| `npm run lint`    | Lint with oxlint                          |
| `npm test`        | Run unit tests (Vitest)                   |

## Folder structure

```
src/
├── app/                 # App root: providers (app.tsx) and route table (router.tsx)
├── components/
│   ├── ui/              # shadcn/ui primitives (generated/owned, keep unopinionated)
│   ├── layout/          # App shell: sidebar, topbar, shell layout
│   └── common/          # Shared, app-specific building blocks (EmptyState, …)
├── config/              # Static config: site metadata, sidebar navigation
├── features/            # Feature modules — one folder per domain (added in later steps)
├── hooks/               # Shared React hooks
├── lib/                 # Framework-agnostic utilities (cn, …)
├── services/            # API clients / data access (added in later steps)
├── styles/              # globals.css — Tailwind entry + design tokens
├── types/               # Shared TypeScript types
└── main.tsx             # Entry point
```

### Overview dashboard (`src/features/dashboard/`)

```
dashboard/
├── overview-page.tsx          # Page layout
├── store.ts                   # Shared dashboard state (selection, grid page, events, AI panel)
├── types.ts
├── data/demo-data.ts          # SIMULATED DEMO DATA — all cameras, events and insights
├── hooks/use-simulated-activity.ts
├── lib/presentation.ts        # Status / severity / event display metadata
└── components/                # Status cards, camera grid + viewer, AI panel, map, activity feed
```

### Live Cameras (`src/features/cameras/`)

Routes: `/cameras` (directory) and `/cameras/:cameraId` (monitoring view).

```
cameras/
├── cameras-page.tsx           # Directory: search, location + connection filters, grid/list views
├── camera-detail-page.tsx     # Monitoring view: feed, prev/next, fullscreen, timeline, panels
├── data/camera-health.ts      # SIMULATED health telemetry, keyed by the shared camera IDs
├── data/camera-timeline.ts    # SIMULATED per-camera history (seeded, stable)
├── lib/use-camera-filters.ts  # Filters kept in the URL (?q=&zone=&status=&view=)
└── components/
```

Camera records come only from `features/dashboard/data/demo-data.ts`; this feature adds health and history keyed by camera ID and never redefines a camera.

### Environment Map (`src/features/environment-map/`)

Route: `/map` (selection is kept in the URL as `?sel=camera:CAM-06`, so Back from a camera page restores it).
**SIMULATED:** a schematic layout in arbitrary 400×280 units — not an architectural drawing, and no geographic coordinates are used.

```
environment-map/
├── environment-map-page.tsx   # Page: map, details, filters, legend, camera list
├── data/layout.ts             # SIMULATED areas, restricted zones, entrances/exits, routes, site structures
├── lib/geometry.ts            # Coverage wedges, zoom / pan maths
├── lib/coverage.ts            # Camera → area matching, coverage gaps, connected areas
├── lib/filters.ts             # Layer + status filters (persisted in localStorage)
├── lib/selection.ts           # URL selection (?sel=)
├── lib/*.test.ts              # Vitest unit tests
└── components/                # Canvas (SVG, zoom/pan), symbols, details, filters, legend, camera list
```

Cameras are never redefined here: positions, headings, status, resolution and health come from `features/dashboard/data/demo-data.ts` and
`features/cameras/data/camera-health.ts`. The layout file references cameras only by ID (entrances/exits) or by position (areas).
Clicking a marker selects it; clicking the selected marker (or "Open camera detail") opens `/cameras/:cameraId`.

### Person Search (`src/features/person-search/`)

Routes: `/search` (search + results) and `/search/match/:matchId` (result detail with cross-camera timeline).
**DEMO / SIMULATED:** no facial recognition, person identification, image analysis or tracking is performed.

```
person-search/
├── person-search-page.tsx        # Search panel (photo / description, filters, history) + results grid
├── match-detail-page.tsx         # Evidence, appearance, confidence & uncertainty, related cameras, timeline
├── data/simulated-subjects.ts    # SIMULATED anonymous clothing tracks keyed by the shared camera IDs
├── lib/appearance.ts             # Scripted "colour + garment" keyword parser and matcher
├── lib/search-engine.ts          # Scripted scoring, filters, visibility penalties (scores capped at 94%)
├── lib/image.ts                  # Validates and downscales the uploaded photo (kept in this browser)
├── store.ts                      # Form, submitted search (sessionStorage) and history (localStorage)
└── components/                   # Dropzone, camera picker, result card, silhouette thumbnail, timeline
```

Results are always presented as *possible visual matches* based on clothing. An uploaded photo is not analysed: a scripted clothing profile stands in for it. Thumbnails are faceless placeholder silhouettes.

### AI Assistant (`src/features/assistant/`)

Route: `/assistant/:conversationId?`. **Scripted demo:** no AI model, external API, microphone or audio is used.

```
assistant/
├── assistant-page.tsx           # History sidebar/drawer, chat, suggestions, composer, voice demo
├── assistant-launcher.tsx       # Floating "Ask VI" popup (hidden on the assistant page)
├── engine/response-engine.ts    # SCRIPTED intent matcher → structured answers from the demo data
├── store/conversation-store.ts  # Conversations, persisted to localStorage (this browser only)
├── lib/incidents.ts             # Incidents = alerts + non-info system events from the shared store
├── data/suggested-questions.ts
└── components/                  # Message cards, camera/incident references, incident dialog, voice panel
```

Each answer has Observed facts, an AI interpretation, a confidence/uncertainty note, and camera and incident references. Camera references open `/cameras/:id`. Incident references open a details dialog; the investigation page is a placeholder until it is built. The voice panel is labelled **DEMO / NOT CONNECTED** and only demonstrates the listening, speaking and stop states.

### Event History (`src/features/event-history/`)

Route: `/events`. Filters, view, page, page size and the open event live in the URL (`?q=&from=&to=&camera=&zone=&type=&severity=&source=&order=&view=&page=&size=&event=`), so Back and shared links restore them.
**SIMULATED:** the platform has no CCTV integration, so every event is labelled *Simulated*. *Real observation* is reserved for events a connected camera feed would supply.

```
event-history/
├── event-history-page.tsx        # Stats, filters, timeline / table, pagination, detail dialog
├── types.ts
├── lib/history.ts                # Collect + de-duplicate events, classify source, filter, paginate, URL state
├── lib/history.test.ts           # Vitest unit tests
├── lib/use-history.ts            # Hooks: entries derived from the shared stores, URL params
├── lib/presentation.ts           # Date formats, source labels
└── components/                   # Toolbar, timeline, table, pagination, source badge, detail dialog
```

No event data is defined here. History is the union of the shared dashboard events (live feed + seed events) and each camera's existing simulated history, keyed by event ID. A camera-history record that restates a shared event (same camera, same type, within a minute, e.g. the CAM-11 "Video signal lost" entry for the outage reported as "Camera offline") is dropped, so one occurrence is listed once. Investigation links, evidence and acknowledgement come from the Investigations and dashboard stores; acknowledging here updates the Overview and notifications. `classifyEvent(event, isObserved)` in `lib/history.ts` is the single place to connect real feeds later. The timeline loads in increments; the table is paginated (25/50/100).

### Alerts (`src/features/alerts/`)

Route: `/alerts` (`?alert=<id>` opens an alert; filters live in the URL too). **SIMULATED:** every alert is demo data and is labelled as such; none is a real security incident.

```
alerts/
├── alerts-page.tsx               # Stats, tabs + filters, list, docked detail panel (dialog on narrower screens)
├── types.ts
├── store.ts                      # alertActions (acknowledge / resolve / reopen / addNote) + session-only notes
├── store.test.ts                 # Lifecycle and cross-store sync tests
├── lib/alerts.ts, alerts.test.ts # Filters, views, counts, related events, URL state
├── lib/use-alerts.ts
└── components/                   # Toolbar, list, panel, resolve dialog, status badge
```

Alerts are the existing `alert` events, not a second list, so nothing is duplicated or invented. Status is derived from the shared event (`getAlertStatus` in `features/dashboard/lib/alert-status.ts`):

| Status | Meaning |
| --- | --- |
| Active | not acknowledged |
| Acknowledged | seen, being handled |
| Resolved | closed (always also acknowledged) |

`ActivityEvent` gained optional `resolved`, `acknowledgedAt` and `resolvedAt`, and the dashboard store gained `resolve` and `reopen`. Because Resolved implies Acknowledged, the Overview, notification bell and camera timeline stay correct without changes, and the Assistant, Overview feed and Event History also say "Resolved". Alerts with an investigation stay in step with it both ways: resolving or reopening an alert resolves or reopens the case, and moving a case to or from Resolved does the same to its alert. The dashboard store no longer trims alerts out of the feed, so their state is never lost. Internal notes are kept per alert for the browser session, like the alerts themselves; investigation notes are shown read-only, not copied.

### Reports (`src/features/reports/`)

Route: `/reports`. The period, custom From/To range, camera / zone / severity filters and the expanded incident live in the URL (`?view=daily|weekly|monthly&date=&from=&to=&camera=&zone=&severity=&incident=`).
**SIMULATED:** every figure comes from the demo's simulated records and is labelled so (page, print and PDF). `Real observation` is reserved for events a connected camera feed would supply; none exist yet, so reports state that no feed is connected.

```
reports/
├── reports-page.tsx              # Header, toolbar, stats, charts, incident reports, print + PDF actions
├── types.ts
├── lib/period.ts                 # Daily / weekly (Mon–Sun) / monthly / custom periods, chart buckets (local time)
├── lib/report.ts                 # buildReport(): stats, trend, severity, camera activity, health, incidents
├── lib/params.ts                 # URL state
├── lib/use-report.ts             # Hooks: report derived from the shared stores
├── lib/pdf.ts                    # PDF export (pdf-lib, loaded only when exporting)
├── lib/*.test.ts                 # Vitest unit tests
└── components/                   # Toolbar, stat cards, SVG charts, health panel, incident reports, print document
```

Nothing is stored or invented. A report is a pure function of the same records the other pages use: the merged event history (live feed, seed events, camera history), alert state, investigations (timeline, evidence, activity, anomaly) and camera health. An *incident* is an alert or an investigation's primary event; its status is the furthest progress of the alert and its case, which the app keeps in step. Incident summaries are assembled from recorded fields, not written by an AI, and the only AI finding shown is an investigation's existing, labelled-simulated anomaly. Daily, weekly and monthly views count what exists: hours or days outside the records the platform holds show no data, which the page states is missing data, not zero activity. Stat cards link to Event History, Alerts, Investigations and Live Cameras with the same scope, and the numbers match those pages.

**Print / PDF.** "Print report" prints a light paper version rendered outside the app shell (the app is hidden in print CSS, so it also works with Ctrl/Cmd+P). "Export PDF" generates a real file with `pdf-lib` (about 180 KB gzipped, loaded on demand), for the whole report or for a single incident. Standard PDF fonts cover Latin text only; other characters are replaced with `?`.

### AI Memory (`src/features/ai-memory/`)

Route: `/memory`. The tab, search, camera / zone / memory-type / date filters and the open pattern live in the URL (`?tab=environment|patterns|timeline|policy&q=&camera=&zone=&type=&from=&to=&status=&pattern=`).
**SIMULATED, and not machine learning.** Everything is seeded or counted from the demo's simulated records; nothing was learned from the real world. Like the scripted assistant, it uses no AI model.

```
ai-memory/
├── ai-memory-page.tsx             # Tabs, filters, patterns + review panel
├── store.ts                       # Operator review decisions (the only thing this page writes), authorisation rule
├── lib/environment.ts             # Environmental Memory from the map layout and camera records
├── lib/patterns.ts                # Pattern rule, confidence heuristic, uncertainty, security relevance
├── lib/policy.ts                  # Security Policy Memory: a frozen, read-only register
├── lib/{timeline,heatmap,memory,params,labels}.ts, lib/use-memory.ts
├── lib/*.test.ts, store.test.ts   # Vitest tests, including the policy-isolation guard
└── components/
```

**Environmental Memory** lists the 11 zones, 12 cameras, 3 entrances/exits and 11 routes the simulated layout declares, plus camera-to-camera relationships *derived* from declared routes. Each is marked Declared or Derived, with observation counts and "last observed" taken from existing events at the related cameras. Routes and relationships have no observations and say so.

**Activity Patterns** are proposed by one fixed rule: the same event title recorded at least 4 times at one camera (`MIN_HITS`). The 3 seeded AI insights already in the demo are listed too, linked to their existing event and investigation. Every pattern shows confidence, evidence source, first/last observed and uncertainty. Confidence for counted patterns is a transparent heuristic (0.20 base, plus up to 0.45 for the number of sightings and 0.25 for their spread, capped at 0.85), shown as "counted"; seeded values are shown as "seeded". The retained records are shorter than a day, so patterns show repetition within that window, not daily routines, and the page says so. Dates narrow the evidence, so patterns are recounted.

**Memory Timeline** shows when each camera first has evidence, when each pattern reached the threshold, where coverage was lost, and operator decisions, all pointing at existing records.

**Security Policy Memory** is a separate, read-only register (restricted zones from the layout, plus safeguards the app already has). No code path connects patterns to it: a test fails if any AI Memory file imports a store or action that can change events, alerts, investigations or the layout.

**Review.** Operators can approve, reject, correct or return a pattern to proposed. A pattern is *security-relevant* when it involves an alert, high/medium severity, a restricted zone, an entrance or exit, or a critical-health camera. For those, the store itself refuses any decision (including undoing one) without an explicit authorisation: a ticked statement, the typed word `AUTHORISE`, and a reason of at least 10 characters. Even then the decision only updates this page's review record; it never changes alert rules, permissions or policy. Decisions last for the browser session.

Each feature (e.g. `features/<name>/`) should own its `components/`, `hooks/`,
`api.ts`, `types.ts` and route component, and export only what other parts of
the app need.

## Design system

Dark-only theme defined as CSS variables in `src/styles/globals.css` and mapped
to Tailwind utilities via `@theme inline`.

| Token            | Value     | Use                                  |
| ---------------- | --------- | ------------------------------------ |
| `primary`        | `#8B5CF6` | Brand accent, active states, focus ring |
| `background`     | `#0A0A0F` | App canvas                           |
| `card`           | `#111118` | Panels                               |
| `surface-raised` | `#15151D` | Elevated surfaces, popovers          |
| `border`         | `#23232E` | Dividers, outlines                   |
| `muted-foreground` | `#8B8B9C` | Secondary text                     |
| `success` / `warning` / `destructive` / `info` | green / amber / red / sky | Status & severity |
| `live`           | `#EF4444` | Live-feed indicator                  |

Fonts: Inter Variable (UI) and JetBrains Mono Variable (timestamps, IDs), bundled locally.

## Adding shadcn/ui components

`components.json` is configured, so on a machine with internet access:

```bash
npx shadcn@latest add dialog
```

Components land in `src/components/ui/` and inherit the theme tokens automatically.
