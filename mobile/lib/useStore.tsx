import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { StoreShape } from "./types.ts";
import { DEFAULT_STORE, loadStore, saveStore } from "./store.ts";

// Same contract as the web useStore hook — [store, update, ready] — backed
// by a single provider so every screen shares one in-memory cache and one
// AsyncStorage persistence path (the web version re-read localStorage per
// page; on mobile the provider is the natural single owner).

type UpdateFn = (updater: (s: StoreShape) => StoreShape) => void;

const StoreContext = createContext<[StoreShape, UpdateFn, boolean]>([DEFAULT_STORE, () => {}, false]);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStoreState] = useState<StoreShape>(DEFAULT_STORE);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(store);
  stateRef.current = store;

  useEffect(() => {
    let alive = true;
    loadStore().then((loaded) => {
      if (!alive) return;
      setStoreState(loaded);
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const update = useCallback<UpdateFn>((updater) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setStoreState(next);
    saveStore(next);
  }, []);

  return <StoreContext.Provider value={[store, update, ready]}>{children}</StoreContext.Provider>;
}

export function useStore(): [StoreShape, UpdateFn, boolean] {
  return useContext(StoreContext);
}
