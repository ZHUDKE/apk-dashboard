# Decision log

Small decisions taken while building the project. Each entry says what was chosen and why.

## Tooling

- **Node.js LTS 26** is the runtime used during development. The project only needs a current LTS release.
- **Path alias `@/`** points to `src/`. It keeps imports short and makes layer names visible in every import, which also makes the boundaries lint rule easier to read.
- **eslint-plugin-boundaries v7** uses the new `boundaries/dependencies` rule with `policies`. The default is `disallow`, so every allowed direction is listed explicitly in `eslint.config.js`. Imports into a feature from outside must target its `index.ts`, checked with `fileInternalPath: 'index.ts'`.
- **Extra lint rule for presenters.** Files in `features/*/ui` and `shared/ui` cannot import `react-redux`, `@reduxjs/toolkit` or the feature data layer. This turns the Container/Presenter rule into a check instead of a convention.
- **`src/main.tsx` and `src/test/` are outside the zones.** `main.tsx` is the composition root that starts MSW and mounts `App`, so it is allowed to see both `mocks` and `app`.

## Architecture

- **One RTK Query API.** `shared/api/baseApi.ts` creates the API with no endpoints. Each feature calls `baseApi.injectEndpoints` in its own `api/` folder. There is one cache and one middleware, and features still own their endpoints.
- **Typed hooks without RootState in shared.** `shared` cannot import `app/store.ts`, so `useAppDispatch` is typed as a generic thunk dispatch and `useAppSelector` accepts selectors that declare the state slice they read.
- **Shared store contract.** `shared/model/storeContract.ts` holds selectors such as `selectConfidenceThreshold` and `selectPollingIntervalMs`. They describe only the state key and the value type. This is how one feature reads data owned by another feature without importing it.
- **Pages wire features together.** The task says a click in the samples table dispatches `selectSample` from the samples feature. A feature may not import another feature, so `SamplesTableContainer` only reports the click through an `onSelectSample` prop and `DashboardPage` dispatches `selectSample`. The same pattern is used in `SettingsPage`, which reads the role from auth and passes `readOnly` to the settings form.
- **Settings belong to the alerts feature.** The structure in the task puts `settingsSlice` and `SettingsForm` in `features/alerts`, so the settings endpoints live in `features/alerts/api/settingsApi.ts`. The slice is filled from RTK Query responses with `addMatcher`, which lets other features read the values synchronously through shared selectors.
- **Contract selectors have defaults.** `selectPollingIntervalMs` and the other settings selectors fall back to default values when the `settings` key is missing, so a feature still works in a store or a test that does not include the settings slice.
- **Job polling.** Each active job gets an invisible `JobPoller` component that calls `useJobPolling`. Every polled job is written into the `getJobs` cache with `updateQueryData`, so the list never needs a full refetch. A tick is skipped while the previous request is still running.
- **Duplicate alerts.** Near the end of a job two polls can overlap and both return `done`. The listener remembers reported job ids and reports each job once. The memory is cleared on logout.
- **Listener middleware per store.** `createAppListenerMiddleware()` builds a fresh middleware for every `makeStore()` call. Tests get an isolated store with their own listeners.
- **Logout clears more than the task asks.** Besides the RTK Query cache and the selected sample, the listener also clears alerts and resets settings to defaults, so nothing from one user is visible to the next user in the same tab.
- **Toast switch.** When notifications are disabled, alerts are still added to the bell list but no toast is shown.
- **Mock server persistence.** Jobs and settings of the mock server are mirrored to `localStorage`. Without this, a page reload would reset settings that an admin had just saved, which looks like a bug during a demo.
- **Mock tokens.** The token is `mock-token-<userId>`. It is not a JWT because nothing in the frontend needs to decode it.
- **React Flow attribution stays visible.** Hiding it is reserved for React Flow Pro subscribers.
- **GitHub Pages deployment.** The base path comes from the `BASE_PATH` environment variable and defaults to `/`. Only the Pages workflow sets it, so local development and tests are unchanged. The router uses `import.meta.env.BASE_URL` as `basename`, and MSW loads its worker from the same base. A copy of `index.html` named `404.html` handles reloads on client routes, which is the usual workaround for static hosts without rewrites.
