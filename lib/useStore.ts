"use client";
import { useCallback, useEffect, useState } from "react";
import type { StoreShape } from "./types";
import { DEFAULT_STORE, loadStore, saveStore } from "./store";

export function useStore(): [StoreShape, (updater: (s: StoreShape) => StoreShape) => void, boolean] {
  const [store, setStoreState] = useState<StoreShape>(DEFAULT_STORE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loaded = loadStore();
    setStoreState(loaded);
    setReady(true);
    document.documentElement.dataset.theme = loaded.profile.theme;
  }, []);

  const update = useCallback((updater: (s: StoreShape) => StoreShape) => {
    setStoreState((prev) => {
      const next = updater(prev);
      saveStore(next);
      document.documentElement.dataset.theme = next.profile.theme;
      return next;
    });
  }, []);

  return [store, update, ready];
}
