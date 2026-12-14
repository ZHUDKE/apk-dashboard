import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SelectionState {
  selectedSha256: string | null;
}

export type SelectionRootState = { selection: SelectionState };

const initialState: SelectionState = { selectedSha256: null };

const selectionSlice = createSlice({
  name: 'selection',
  initialState,
  reducers: {
    selectSample(state, action: PayloadAction<string>) {
      state.selectedSha256 = action.payload.toLowerCase();
    },
    clearSelection(state) {
      state.selectedSha256 = null;
    },
  },
});

export const { selectSample, clearSelection } = selectionSlice.actions;
export const selectionReducer = selectionSlice.reducer;

export const selectSelectedSample = (state: SelectionRootState) => state.selection.selectedSha256;
