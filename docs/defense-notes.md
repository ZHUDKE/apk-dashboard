# Oral defense notes

Short answers to the questions the examiner is most likely to ask. Each answer points to a file that can be opened during the defense.

## 1. Why a feature-based architecture?

Because changes in this product happen per business capability: jobs, samples, alerts. In a feature-based layout everything about jobs lives in `src/features/jobs`, behind one public file, `index.ts`. A change in jobs does not touch other folders, a feature can be developed and tested alone, and it can be deleted by removing one folder and a few lines in `app/` and `pages/`. A layer-based layout would spread the same change over `components/`, `reducers/`, `services/` and `hooks/`.

## 2. How do features communicate if they cannot import each other?

In three ways, all outside the features themselves:

- **Shared selectors** in `src/shared/model/storeContract.ts`. Samples reads the confidence threshold and jobs reads the polling interval, both owned by alerts.
- **Listener middleware** in `src/app/listeners.ts`. A finished job in jobs creates an alert in alerts. Logout in auth clears the API cache and the selected sample in samples.
- **Composition in pages.** `DashboardPage` turns a row click from dashboard into `selectSample` from samples. `SettingsPage` passes `readOnly` from auth to the settings form.

## 3. How is the architecture enforced, not just described?

`eslint.config.js` uses `eslint-plugin-boundaries` with a default `disallow` policy and lists every allowed direction. Imports into a feature from outside must target its `index.ts`. A second rule forbids Redux imports in `ui/` presenters. `src/test/boundaries.test.ts` runs ESLint on virtual files and proves that forbidden imports fail. Demo: add `import { alertAdded } from '@/features/alerts'` to any file in `features/jobs` and run `npm run lint`.

## 4. Why Redux Toolkit and not the Context API?

Context re-renders every consumer when its value changes, so frequent updates such as job progress would cause unnecessary renders. Context has no caching, request deduplication or cache invalidation, which RTK Query gives for free. It has no middleware, so the jobs to alerts reaction would need a custom event bus. Redux DevTools show every action, which helps with async flows. Context is still fine for rarely changing values like a theme.

## 5. RTK Query or createAsyncThunk, what is the difference?

Both are in the project on purpose. `src/features/jobs/model/fetchJobHistory.ts` and `jobsSlice.ts` show the manual way: I write the request, the error mapping, the abort handling and the `idle | loading | succeeded | failed` status myself. RTK Query endpoints in `api/` give `isLoading`, `isFetching`, `error`, caching by arguments and deduplication in a few lines. RTK Query is the default for server data. A thunk is useful when the flow is unusual or must be combined with client logic.

## 6. What happens with 20 features?

The structure itself scales: each feature is a folder with the same internal layout. The pressure points are `app/listeners.ts`, which would grow and should be split by domain event, and the store contract, which needs a test that builds the real store and calls every shared selector. Cache tags in RTK Query are global strings and need a naming convention. With several teams, the public `index.ts` of each feature is the place where the code could later be cut into separate packages or micro-frontends.

## 7. How do you test a presenter?

Render it with props and check the output and the callbacks. `src/features/dashboard/ui/SamplesTable.test.tsx` renders the table with two samples, checks the rows, clicks a row and expects `onSelect` with the right hash, changes a filter and expects `onFiltersChange`, and checks the error state with *Retry*. No store, router or network is needed, which is the main benefit of the Container and Presenter split.

## 8. How are loading, success and error states handled?

Every data block follows one pattern: `Spinner`, then content, or `ErrorState` with a retry callback, or `EmptyState`. The error can be triggered on purpose with *Simulate error* on the dashboard, which calls `/api/stats?fail=1`. Any request with the header `x-mock-fail: 1` also returns 500. About 10 percent of analysis jobs fail and show an error alert.

## 9. How does polling work and how does it stop?

`src/shared/hooks/usePolling.ts` runs `setInterval` while `enabled` is true and clears it when `enabled` becomes false or the component unmounts. `useJobPolling` in the jobs feature passes `enabled = status is queued or processing`, takes the interval from settings through a shared selector, and skips a tick while a request is still in flight. Each response is written into the job list cache with `updateQueryData`. The test `usePolling.test.ts` checks that polling stops when the condition changes.

## 10. Why MSW instead of a real backend or json-server?

The project must start with `npm install && npm run dev` on a clean machine. MSW runs inside the browser through a service worker, so there is no second process. The app uses real `fetch` calls with real status codes, headers and latency, so replacing the mock with a real FastAPI backend later only means setting `VITE_USE_MOCKS=false` and pointing `/api` at the server. The same mock also works in `npm run preview`.

## Extra questions worth preparing

- **Why is shared not allowed to import features?** Shared is the most reused layer. If it depended on a feature, every other feature would depend on it too, which creates cycles.
- **Where is business logic?** In `model/` and `hooks/`: slices, the call graph layout, job polling. Containers only connect, presenters only render.
- **How is the token added to requests?** `prepareHeaders` in `src/shared/api/baseApi.ts` reads it from the store through a structural type, so shared does not import auth.
- **Why is logout handled in a listener?** Logout is an auth event, but its consequences belong to other features. The listener keeps auth unaware of them.
- **What is the bundle size?** From `npm run build`: main chunk 432.35 kB, 138.35 kB gzipped. Recharts and React Flow are in lazy chunks. Pages are loaded on demand.
- **Are the numbers real?** No. All data is synthetic and generated with a fixed seed. It is not output of the thesis model.
