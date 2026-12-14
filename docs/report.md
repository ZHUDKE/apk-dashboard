# Design and Implementation of a Modular Frontend Architecture for an APK Malware Analysis Dashboard

**Course:** Design and Implementation of a Modular Frontend Application Architecture, Assignment 1
**Stack:** React 19, TypeScript, Redux Toolkit, RTK Query, React Router, MSW, React Flow, Recharts
**Repository status:** draft technical report

## 1. Introduction and requirements analysis

The project is a web dashboard for analysts who classify Android application packages as malware or benign. The domain comes from my master thesis, which combines static APK features with function call graphs to detect malicious applications. Analysts need a tool around such a model: a place to see the collection, submit a sample, follow the analysis and understand a verdict. This assignment builds that frontend. The model is not part of the work, so all values come from a seeded generator and a mock REST API, and the interface says so.

The assignment asks for an analytics or project management application with authentication, a dashboard, task management, data visualisation, notifications and settings. These map naturally onto the domain:

| Assignment module | Domain feature in this project |
|---|---|
| Authentication and profile | Login with two roles, analyst and admin, profile in the header |
| Dashboard and analytics | Collection statistics, charts by malware family and by month, searchable sample table |
| Project or task management | Analysis jobs that move from queued to processing to done or failed |
| Data visualisation | Function call graph of a sample and a feature importance chart |
| Notifications and settings | Alerts when jobs finish, toasts, a bell with an unread counter, shared analysis settings |

Functionally, a user must sign in before seeing data, and an analyst may view settings but not change them. The dashboard loads statistics and a paginated list, supports search and filters, and shows an error state that can be triggered and recovered from. A submitted job updates its progress without a reload, and a finished job produces a notification on any page. A sample page shows a verdict, a call graph and an explanation, and reacts to the confidence threshold from settings.

The non-functional requirements matter more for this course. Each module should be developed and tested without touching the others. Dependencies should be few, explicit and checked by a tool. Loading, success and error states must be handled uniformly. The project must start with `npm install && npm run dev` on a clean machine, which is why the mock backend runs in the browser.

## 2. Architectural design

### 2.1 Layers and the dependency rule

The code is organised in four layers plus a mock backend. The rule is that a layer may only depend on layers below it:

```
app + pages  ->  features  ->  shared  ->  mock API
```

The **app** layer creates the store, router, layout and the listeners that connect features; it is the only layer that knows all features. The **pages** layer has one component per route and composes features into screens. The **features** layer contains five business modules: `auth`, `dashboard`, `jobs`, `samples` and `alerts`. The **shared** layer holds code without business ownership: the RTK Query base API, UI kit, generic hooks, formatting helpers, domain types and a few shared selectors. The **mocks** folder is a fake backend that depends only on shared types.

The rule is enforced by `eslint-plugin-boundaries`: each folder is an element type, every dependency is disallowed by default, and each allowed direction is listed explicitly. Code outside a feature may import only the feature's `index.ts`, which gives every feature an explicit public API. Presenters in `ui/` folders may not import Redux or the data layer. A test runs the real ESLint configuration on virtual files and checks that each forbidden import fails.

### 2.2 Feature modules

Every feature uses the same folders: `api/` for RTK Query endpoints, `model/` for slices, thunks and pure logic, `hooks/`, `containers/`, `ui/` for presenters, and `index.ts` as the public API.

Features never import each other. A change inside `jobs` cannot break `alerts` at compile time, and a feature can be removed by deleting its folder and the few lines in `app/` and `pages/` that use it. The cost is that cross-feature behaviour needs a mediator: shared selectors, listener middleware or page composition, described in section 4.

### 2.3 Diagram

```mermaid
flowchart TD
    App["app: store, router, layout, listeners"] --> Pages["pages"]
    App --> F
    Pages --> F
    subgraph F["features, no imports between them"]
        Auth["auth"]
        Dash["dashboard"]
        Jobs["jobs"]
        Samples["samples"]
        Alerts["alerts and settings"]
    end
    F --> Shared["shared: baseApi, ui, hooks, lib, storeContract, types"]
    App --> Shared
    Pages --> Shared
    Shared -. "HTTP /api" .-> Mocks["MSW mock API"]
```

A more detailed layer diagram, a sequence diagram of the job flow and a table of feature responsibilities are in `docs/architecture.md`.

## 3. Implementation

### 3.1 Features

**auth** keeps the token and user in `authSlice`, which reacts to the login mutation through `addMatcher`. The session is stored in `localStorage` inside `try/catch`, because storage can be disabled or hold corrupted JSON; the user then simply starts logged out. `RequireAuth` guards every route except login.

**dashboard** shows stat cards, a bar chart by family and a line chart by month, plus a samples table with search, filters and pagination. *Simulate error* switches the stats query to `/api/stats?fail=1`, and the container renders `ErrorState` with *Retry*.

**jobs** validates a SHA-256 hash, can pick a random known hash, polls active jobs until they finish, and loads the job history with `createAsyncThunk` for the comparison in section 4.

**samples** shows a verdict card, a React Flow call graph and a feature importance chart. A pure function in `model/callGraphLayout.ts` places nodes in layers by the longest call chain from an entry point, after removing back edges found by a depth-first search. A unit test with a cyclic graph exposed a bug in my first version, which shows why such logic belongs in `model/`, where it is testable without rendering.

**alerts** owns notifications and settings: toasts, a bell with an unread counter, and a settings form saved to `/api/settings`. The server rejects changes from an analyst with 403.

### 3.2 Container and Presenter

`SamplesTableContainer` owns the filter state, debounces the search, calls the RTK Query hook and maps the result to props. `SamplesTable` renders rows, controls and pagination from props and reports actions through callbacks, without knowing where data comes from. Its test therefore needs no store or network. The lint rule from 2.1 keeps this separation from eroding.

### 3.3 Custom hooks and shared services

`useDebounce` delays a value until it stops changing. `usePolling` calls a function at an interval while a condition holds and stops when it becomes false or the component unmounts. `useJobPolling` in the jobs feature combines it with a lazy RTK Query trigger and the interval from settings, and skips a tick while a request is still running.

The main shared service is `baseApi`, one `createApi` instance with base URL `/api` and a `prepareHeaders` function that adds the bearer token. Features extend it with `injectEndpoints`, so there is one cache and one middleware while each feature owns its endpoints. Since shared code cannot import auth, the token is read through a structural type instead of `AuthState`.

### 3.4 Mock backend

MSW intercepts real `fetch` calls in a service worker. A catch-all handler adds 300 to 900 ms latency, returns 500 for the header `x-mock-fail: 1` and 401 without a valid token. Job status is derived from the time since creation, and about one job in ten fails. `VITE_USE_MOCKS` is true by default, so `npm run preview` also works without a backend.

## 4. State management and asynchronous operations

### 4.1 Two approaches side by side

Most server data is handled by RTK Query. The job history uses `createAsyncThunk` with a hand-written slice. Having both in one project makes the comparison concrete.

With RTK Query, a few lines of endpoint definition give a hook with `data`, `error`, `isLoading` and `isFetching`, caching by arguments and deduplication: the stats cards and the family filter share one request.

With `createAsyncThunk`, `fetchJobHistory` writes the request, reads the token, maps HTTP errors with `rejectWithValue` and passes an `AbortSignal`. The slice handles `pending`, `fulfilled` and `rejected`, stores a status of `idle`, `loading`, `succeeded` or `failed`, and must treat an aborted request as `idle` rather than an error. That is about forty lines RTK Query provides for free. The manual slice still cooperates with the cache: it adds finished jobs to the history by matching `getJob.matchFulfilled`.

### 4.2 Loading, success and error states

Every data block shows a `Spinner` while loading, the content on success, `ErrorState` with retry on failure and `EmptyState` for empty results. The sample page separates a 404 "Sample not found" from a server error, and does not request a graph for a sample that has none.

### 4.3 Predictable updates

All changes go through pure reducers. Impure values, such as the id and time of a new alert, are created in the action's `prepare` callback. Each polled job is written into the `getJobs` cache with `updateQueryData`, so the list changes through one path instead of a full refetch.

### 4.4 Listener middleware

When `getJob` returns a job with status `done`, a listener in `app/listeners.ts` dispatches `alertAdded` with "Analysis finished" and the family or "benign"; a `failed` job produces an error alert. Two polls can overlap at the end of a job, so the listener remembers reported job ids. On logout it resets the RTK Query cache, the selected sample, alerts and settings. A factory creates the middleware inside `makeStore()`, so each test gets an isolated store.

### 4.5 Communication between independent components

Features communicate in three ways without importing each other. **Shared selectors** in `shared/model/storeContract.ts` give read access to another feature's state: samples reads the confidence threshold and jobs reads the polling interval, both owned by alerts, with defaults when the slice is absent. **Listener middleware** turns an event of one feature into an action of another, as above. **Pages compose features**: `DashboardPage` receives a row click from dashboard and dispatches `selectSample` from samples, and `SettingsPage` passes `readOnly` from auth to the settings form.

## 5. Architectural evaluation

### 5.1 Scalability and maintainability risks

The design has weak points that would grow with the project.

- **Implicit store contract.** Shared selectors depend on the keys `auth` and `settings`; renaming a key breaks them only at runtime. A contract test on the real store would close this gap.
- **The app layer can grow into a god module.** Every cross-feature rule adds code to `listeners.ts`. With twenty features it should be split by domain event, and features should publish typed domain events instead of being matched on RTK Query actions.
- **Barrel files and bundling.** Barrels first pulled chart and graph code into the main chunk. Marking sources as side-effect free fixed it: the build now shows a main chunk of 432.35 kB, 138.35 kB gzipped, Recharts in a separate 394.67 kB chunk and the React Flow sample page in 242.17 kB. The 473.64 kB mock worker chunk loads only with mocks enabled.
- **Global cache tags.** `injectEndpoints` keeps ownership per feature, but tag names are global strings that two features could reuse with different meanings.
- **Duplicated table styles** in dashboard and jobs suggest a shared `Table` component.

### 5.2 Comparison with a layer-based architecture

A layer-based structure groups code by type: `components/`, `reducers/`, `services/`, `hooks/`. It is simple and familiar, but as the application grows one change, such as a new job field, touches four distant folders, and nothing stops a jobs component from importing an alerts reducer. The feature-based structure keeps jobs in one folder behind a public API, at the cost of more initial ceremony and mediators between features. With five modules this cost is small, and lint makes the boundaries enforceable.

### 5.3 Comparison with micro-frontends

Micro-frontends split the product into independently built and deployed applications joined at runtime, for example with Module Federation. They give the strongest isolation and independent releases per team, but bring runtime integration, dependency version conflicts, duplicated libraries and harder shared state. With one developer, one release and closely related screens, they would add cost without benefit. The feature-based monolith is a good step before them: a feature's public API is already the seam to cut along if it ever needs its own team.

### 5.4 Redux Toolkit compared with the Context API

The Context API shares state without a library and suits rarely changing values such as a theme. Here it falls short. Every consumer re-renders when the value changes, so frequent job progress updates would need many split contexts. It has no caching, deduplication or invalidation, so RTK Query's behaviour would be written by hand. It has no middleware, so connecting jobs and alerts would need a custom event bus. Redux DevTools also show every action, which helps with asynchronous flows. Redux Toolkit removed most classic Redux boilerplate, so the remaining cost is mainly learning.

### 5.5 Justification of decisions

Strict TypeScript matters because features communicate only through declared types. Redux Toolkit with RTK Query covers client and server state with one store and one asynchronous pattern. React Router gives nested routes and lazy loading. MSW beats a JSON server here: no second process, works in the production preview, real status codes and headers. React Flow and Recharts are mature libraries for the two visualisations the domain needs. CSS Modules keep styles local without a UI framework. `eslint-plugin-boundaries` turns the architecture into a check. Smaller decisions are in `docs/decisions.md`.

## 6. Conclusion and future work

The project implements five independent features in a layered, feature-based architecture with explicit public APIs, a lint-enforced Container and Presenter split, shared hooks and one RTK Query service. It handles loading, success and error states consistently and connects features through shared selectors, listener middleware and page composition, never through direct imports. Twenty-four tests cover reducers, hooks, a presenter, listeners, the mock API, the graph layout and the architecture rules.

The main next step is to replace the mock with the thesis backend: a FastAPI service running the CatBoost and graph neural network model. Since all requests go through `baseApi` and the mock is disabled by one environment variable, this mostly means changing the base URL and adjusting types. Further work: APK upload instead of hashes, server-sent events instead of polling, a store contract test, Playwright end-to-end tests and a shared table component.
