import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./useAuth";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export type SourceType = "scenario" | "ocr" | "manual" | "pdf";

export interface LibraryItem {
  id: string;
  title: string;
  sourceType: SourceType;
  contentBody: string;
  metadata?: Record<string, unknown> | null;
  progressPercentage: number;
  chunkIndex: number;
  totalChunks: number;
  completedBlocks: number[];
  isCompleted: boolean;
  pdfStorageKey?: string;
  lastPageRead?: number;
  totalPages?: number;
  createdAt: string;
  lastAccessedAt: string;
}

export function useLibraryApi() {
  const { token } = useAuth();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const headers = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const load = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    try {
      const resp = await fetch(`${API_BASE}/library`, { headers: headers() });
      if (resp.ok) setItems(await resp.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token, headers]);

  useEffect(() => { load(); }, [load]);

  const addItem = useCallback(
    async (item: {
      title: string;
      sourceType: SourceType;
      contentBody: string;
      metadata?: Record<string, unknown>;
      pdfStorageKey?: string;
      totalPages?: number;
      totalChunks?: number;
    }) => {
      const resp = await fetch(`${API_BASE}/library`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify(item),
      });
      if (!resp.ok) throw new Error("Failed to create library item");
      const created: LibraryItem = await resp.json();
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [headers]
  );

  const updateProgress = useCallback(
    async (
      id: string,
      progressPercentage: number,
      options?: {
        chunkIndex?: number;
        lastPageRead?: number;
        completedBlocks?: number[];
        isCompleted?: boolean;
      }
    ) => {
      const resp = await fetch(`${API_BASE}/library/${id}/progress`, {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ progressPercentage, ...options }),
      });
      if (resp.ok) {
        const updated: LibraryItem = await resp.json();
        setItems((prev) => prev.map((i) => (i.id === id ? updated : i)));
        return updated;
      }
    },
    [headers]
  );

  const removeItem = useCallback(
    async (id: string) => {
      await fetch(`${API_BASE}/library/${id}`, { method: "DELETE", headers: headers() });
      setItems((prev) => prev.filter((i) => i.id !== id));
    },
    [headers]
  );

  const getLastAccessed = useCallback(() => {
    if (!items.length) return null;
    return [...items].sort(
      (a, b) => new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime()
    )[0];
  }, [items]);

  return { items, loading, addItem, updateProgress, removeItem, getLastAccessed, reload: load };
}
