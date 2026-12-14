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
