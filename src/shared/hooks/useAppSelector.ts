import { useSelector } from 'react-redux';

/**
 * Each feature selector declares only the slice of state it reads, for example
 * `(state: { auth: AuthState }) => ...`. The full RootState lives in app/ and shared
 * cannot import it, so the selector parameter is typed as `never` here.
 */
export function useAppSelector<TSelected>(selector: (state: never) => TSelected): TSelected {
  return useSelector(selector as (state: unknown) => TSelected);
}
