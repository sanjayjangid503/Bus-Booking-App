import { useSelector } from "react-redux";
import { put, store } from "@/app/state/store";

export function createStorageStore<T>(kind: "local" | "session", key: string) {
  const storage = () => kind === "local" ? window.localStorage : window.sessionStorage;
  function restore() {
    try {
      const raw = storage().getItem(key);
      store.dispatch(put({key,value:raw ? JSON.parse(raw) : null}));
    } catch { store.dispatch(put({key,value:null})); }
  }
  if (typeof window !== "undefined") {
    restore();
    window.addEventListener("storage", event => {
      if (event.storageArea === storage() && (event.key === key || event.key === null)) restore();
    });
  }
  function set(value:T | null) {
    store.dispatch(put({key,value}));
    try {
      if (value === null) storage().removeItem(key);
      else storage().setItem(key,JSON.stringify(value));
    } catch { /* Keep the active tab usable when storage is unavailable. */ }
  }
  const select = (state:Record<string,unknown>) => (state[key] as T | undefined) ?? null;
  return { get:() => select(store.getState()), set, useValue:() => useSelector(select) };
}
