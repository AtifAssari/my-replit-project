import { useState, useCallback } from "react";
import { useAuth } from "./useAuth";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export interface AudioAsset {
  id: string;
  sourceId: string;
  originalAudioUrl: string;
  proAudioUrl: string;
  durationMs?: number;
  performanceScore?: number;
  createdAt: string;
}

export function useAudioAssets(sourceId: string) {
  const { token } = useAuth();
  const [assets, setAssets] = useState<AudioAsset[]>([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const load = useCallback(async () => {
    if (!token || !sourceId) return;
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/audio-assets/${sourceId}`, {
        headers: authHeaders(),
      });
      if (resp.ok) setAssets(await resp.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token, sourceId, authHeaders]);

  const saveAsset = useCallback(
    async (params: {
      originalAudioUrl: string;
      proAudioUrl: string;
      durationMs?: number;
      performanceScore?: number;
    }) => {
      if (!token) return null;
      const resp = await fetch(`${API_BASE}/audio-assets`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ sourceId, ...params }),
      });
      if (!resp.ok) throw new Error("Failed to save audio asset");
      const asset: AudioAsset = await resp.json();
      setAssets((prev) => [asset, ...prev]);
      return asset;
    },
    [token, sourceId, authHeaders]
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      if (!token) return;
      await fetch(`${API_BASE}/audio-assets/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      setAssets((prev) => prev.filter((a) => a.id !== id));
    },
    [token, authHeaders]
  );

  return { assets, loading, load, saveAsset, deleteAsset };
}
