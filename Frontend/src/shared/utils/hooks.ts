"use client";

import { useSelector } from "react-redux";
import { store, put, remove } from "@/app/state/store";
import { useId, useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { toLocalYMD } from "@/shared/utils/format";
import { errorMessage } from "@/shared/api/api";

const noopSubscribe = () => () => {};

/** False during SSR/prerender and the hydration pass, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Current time, refreshed every `interval` ms. Returns 0 on the server. */
export function useNow(interval = 1000) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const id = window.setInterval(cb, interval);
      return () => window.clearInterval(id);
    },
    [interval],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / interval) * interval,
    () => 0,
  );
}

/** Today's local date (YYYY-MM-DD), or "" before hydration. */
export function useToday() {
  const now = useNow(60_000);
  return now ? toLocalYMD(new Date(now)) : "";
}

interface QueryState<T> {
  key: string | null;
  data?: T;
  error?: string;
}

/**
 * Fetches whenever `key` changes (pass null to skip). Keeps the previous data
 * while a new request is in flight so the UI doesn't flash empty.
 */
export function useQuery<T>(key: string | null, fetcher: () => Promise<T>) {
  const [nonce, setNonce] = useState(0);
  const id = "query:" + useId();
  const state = useSelector((root: Record<string, unknown>) => root[id] as QueryState<T> | undefined);
  useEffect(() => () => { store.dispatch(remove(id)); }, [id]);
  const requestKey = key === null ? null : `${key}#${nonce}`;

  const run = useEffectEvent(() => fetcher());

  useEffect(() => {
    if (requestKey === null) return;
    let active = true;
    run().then(
      (data) => active && store.dispatch(put({key:id,value:{key:requestKey,data}})),
      (err) => active && store.dispatch(put({key:id,value:{key:requestKey,error:errorMessage(err)}})),
    );
    return () => {
      active = false;
    };
  }, [requestKey,id]);

  const settled = state?.key === requestKey;
  return {
    data: state?.data,
    error: settled ? state?.error : undefined,
    loading: requestKey !== null && !settled,
    refetch: useCallback(() => setNonce((n) => n + 1), []),
  };
}
