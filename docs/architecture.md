# Architecture

The application is a feature-based single page application. Code is grouped by business capability first and by technical role second. Dependencies point in one direction only, and the direction is checked by ESLint on every run of `npm run lint`.

## Layers and dependency rule

```mermaid
flowchart TD
    main["main.tsx<br/>composition root"]
    subgraph APP["app layer"]
        store["store.ts<br/>configureStore, baseApi middleware"]
        listeners["listeners.ts<br/>listener middleware"]
        router["router.tsx + layout"]
    end
    subgraph PAGES["pages layer"]
        pages["LoginPage, DashboardPage, JobsPage,<br/>SamplePage, SettingsPage, NotFoundPage"]
    end
    subgraph FEATURES["features layer, no imports between features"]
        auth["auth"]
        dashboard["dashboard"]
        jobs["jobs"]
        samples["samples"]
        alerts["alerts and settings"]
    end
    subgraph SHARED["shared layer"]
        baseApi["api/baseApi"]
        ui["ui kit"]
        hooks["hooks"]
        contract["model/storeContract<br/>shared selectors"]
        types["types/domain"]
    end
    subgraph MOCKS["mock backend"]
        msw["MSW handlers + in-memory db"]
    end

    main --> APP
    main --> msw
    router --> pages
    APP --> FEATURES
    pages --> FEATURES
    APP --> SHARED
    pages --> SHARED
    FEATURES --> SHARED
    msw --> types
    baseApi -. "HTTP /api/*" .-> msw
```

| From | May import | Must not import |
|---|---|---|
| `app` | `app`, `pages`, any feature `index.ts`, `shared` | feature internals |
| `pages` | any feature `index.ts`, `shared` | other pages, feature internals, `app` |
| `features/X` | files inside `X`, `shared` | any other feature, `pages`, `app` |
| `shared` | `shared` | everything else |
| `mocks` | `mocks`, `shared` | everything else |

Two extra rules apply inside features:

1. **Public API only.** Code outside a feature imports only `features/<name>/index.ts`. The lint rule checks `fileInternalPath: 'index.ts'`.
2. **Container and Presenter.** Files in `features/*/ui` and `shared/ui` cannot import `react-redux`, `@reduxjs/toolkit` or the feature data layer. They receive data and callbacks through props.

A test in `src/test/boundaries.test.ts` runs the real ESLint configuration on small virtual files to prove these rules are enforced.

## Inside a feature

```
features/jobs/
  api/          RTK Query endpoints injected into baseApi
  model/        slices, thunks, pure business logic
  hooks/        feature hooks that combine store and shared hooks
  containers/   connect store and API to presenters
  ui/           presenters, props only
  index.ts      the only entry point for other layers
```

## Communication between features

Features stay independent, yet the product needs them to work together. Three mechanisms are used, and none of them requires one feature to import another.

| Mechanism | Example |
|---|---|
| **Shared selectors** in `shared/model/storeContract.ts` | `samples` reads the confidence threshold and `jobs` reads the polling interval owned by `alerts` |
| **Listener middleware** in `app/listeners.ts` | a finished job in `jobs` creates an alert in `alerts`; logout in `auth` clears the API cache, the selection in `samples`, alerts and settings |
| **Composition in pages** | `DashboardPage` receives a row click from `dashboard` and dispatches `selectSample` from `samples`; `SettingsPage` reads the role from `auth` and passes `readOnly` to the settings form |

### Job lifecycle from submit to alert

```mermaid
sequenceDiagram
    autonumber
    actor Analyst
    participant Form as SubmitJobForm (jobs/ui)
    participant JC as JobsContainer (jobs)
    participant RTK as jobsApi (RTK Query)
    participant API as MSW /api/jobs
    participant Poll as useJobPolling + usePolling
    participant L as app/listeners.ts
    participant A as alertsSlice (alerts)
    participant T as ToasterContainer and bell

    Analyst->>Form: enter SHA-256, submit
    Form->>JC: onSubmit(sha256)
    JC->>RTK: createJob({ sha256 })
    RTK->>API: POST /api/jobs
    API-->>RTK: 201 job, status queued
    RTK->>RTK: updateQueryData('getJobs') prepends the job
    JC->>Poll: JobPoller mounts for the active job
    loop every pollingIntervalMs from settings
        Poll->>RTK: getJob(id)
        RTK->>API: GET /api/jobs/:id
        API-->>RTK: processing, progress grows
        RTK->>RTK: updateQueryData('getJobs') replaces the job
    end
    API-->>RTK: status done (or failed)
    RTK-->>L: getJob.matchFulfilled action
    Poll->>Poll: status is final, interval cleared
    L->>A: dispatch alertAdded("Analysis finished: family")
    A-->>T: new unread alert
    T-->>Analyst: toast and bell counter
```

## Features

| Feature | Responsibility | Public API (`index.ts`) | Depends on |
|---|---|---|---|
| `auth` | Login form and validation, token and user in `authSlice`, persistence in `localStorage`, route guard, user menu and logout | `authReducer`, `credentialsReceived`, `loggedOut`, `logout`, `selectCurrentUser`, `selectIsAuthenticated`, `selectToken`, `useAuth`, `RequireAuth`, `LoginContainer`, `UserMenuContainer`, `authApi` | `shared/api`, `shared/ui`, `shared/hooks`, `shared/lib` |
| `dashboard` | Stat cards, family bar chart, monthly line chart, samples table with debounced search, filters and pagination, simulated error with retry | `statsApi`, `StatsContainer`, `SamplesTableContainer` | `shared/api`, `shared/ui`, `shared/hooks` (`useDebounce`), `shared/lib` |
| `jobs` | Job submission with SHA-256 validation, job list with progress, polling, job history through `createAsyncThunk` | `jobsApi`, `jobsReducer`, `selectJobHistory`, `fetchJobHistory`, `useJobPolling`, `isJobActive`, `JobsContainer` | `shared/api`, `shared/hooks` (`usePolling`), `shared/model` (polling interval, token), `shared/ui` |
| `samples` | Sample page with verdict card, call graph on React Flow, feature importance chart, low confidence badge, selected sample | `samplesApi`, `selectionReducer`, `selectSample`, `clearSelection`, `selectSelectedSample`, `SampleDetailsContainer`, `LastSampleLinkContainer` | `shared/api`, `shared/model` (confidence threshold), `shared/ui`, `shared/lib` |
| `alerts` | Notifications list, toasts, bell with unread counter, settings slice, settings form and API | `alertsReducer`, `alertAdded`, `alertRead`, `allAlertsRead`, `alertsCleared`, `toastDismissed`, `selectAlerts`, `selectUnreadCount`, `settingsReducer`, `settingsReset`, `selectSettings`, `settingsApi`, `useSettingsSync`, `ToasterContainer`, `NotificationBellContainer`, `SettingsContainer` | `shared/api`, `shared/model` (default settings), `shared/ui`, `shared/hooks` |

## State shape

```ts
{
  api:       RTK Query cache for every endpoint of every feature
  auth:      { token, user }
  jobs:      { history: { items, status: 'idle' | 'loading' | 'succeeded' | 'failed', error } }
  selection: { selectedSha256 }
  alerts:    { items, toastIds }
  settings:  { values: { confidenceThreshold, pollingIntervalMs, notificationsEnabled }, loadedFromServer }
}
```

Server data lives in the RTK Query cache. Slices keep only client state, plus data that other features must read synchronously, such as settings. The keys `auth` and `settings` are part of the shared store contract.

## Mock REST API

`src/mocks/handlers.ts` runs inside the browser through a service worker. A first catch-all handler adds 300 to 900 ms latency, returns 500 for any request with the header `x-mock-fail: 1`, and returns 401 without a valid token. The handlers then implement the endpoints listed in the task. Job status is derived from the time since the job was created, so polling sees queued, then processing with growing progress, then done or failed after 8 to 12 seconds. About 10 percent of jobs fail.
