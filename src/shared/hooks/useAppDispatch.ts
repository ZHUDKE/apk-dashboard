import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { useDispatch } from 'react-redux';

/**
 * shared must not import app/store, so the dispatch type is declared structurally.
 * It accepts plain actions and thunks, which is all features need.
 */
export type AppThunkDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

export const useAppDispatch: () => AppThunkDispatch = useDispatch;
