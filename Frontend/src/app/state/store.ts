import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

const values = createSlice({
  name: "application",
  initialState: {} as Record<string, unknown>,
  reducers: {
    put(state, {payload}: PayloadAction<{key:string; value:unknown}>) { state[payload.key] = payload.value; },
    remove(state, {payload}: PayloadAction<string>) { delete state[payload]; },
  },
});
export const {put,remove} = values.actions;
export const store = configureStore({ reducer: values.reducer, devTools: false });
export const serverSnapshot = {};
