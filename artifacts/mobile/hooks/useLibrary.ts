import AsyncStorage from "@react-native-async-storage/async-storage";
import { useState, useEffect, useCallback } from "react";
import { STORAGE_KEYS, LibraryItem } from "@/constants/storage";

export function useLibrary() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.LIBRARY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async (updated: LibraryItem[]) => {
    setItems(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(updated));
  }, []);

  const addItem = useCallback(
    async (item: Omit<LibraryItem, "id" | "createdAt" | "lastAccessedAt">) => {
      const newItem: LibraryItem = {
        ...item,
        id: `lib_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        lastAccessedAt: new Date().toISOString(),
      };
      const updated = [newItem, ...items];
      await save(updated);
      return newItem;
    },
    [items, save]
  );

  const updateProgress = useCallback(
    async (id: string, progressPercentage: number, chunkIndex?: number) => {
      const updated = items.map((i) =>
        i.id === id
          ? {
              ...i,
              progressPercentage,
              chunkIndex,
              lastAccessedAt: new Date().toISOString(),
            }
          : i
      );
      await save(updated);
    },
    [items, save]
  );

  const removeItem = useCallback(
    async (id: string) => {
      const updated = items.filter((i) => i.id !== id);
      await save(updated);
    },
    [items, save]
  );

  const getLastAccessed = useCallback(() => {
    if (!items.length) return null;
    return [...items].sort(
      (a, b) =>
        new Date(b.lastAccessedAt).getTime() -
        new Date(a.lastAccessedAt).getTime()
    )[0];
  }, [items]);

  return { items, loading, addItem, updateProgress, removeItem, getLastAccessed, reload: load };
}
