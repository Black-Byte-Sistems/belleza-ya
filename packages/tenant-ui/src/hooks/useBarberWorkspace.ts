import { useCallback, useEffect, useState } from 'react';
import type { AuthSessionDto, BusinessVertical } from '@belleza-ya/shared';
import { isSessionExpired } from '../services/api-errors.js';
import { apiClient } from '../services/api-client.js';
import type { BarberWorkspaceData, DataSourceMode } from '../types/index.js';

function storageKeyFor(vertical: BusinessVertical): string {
  return `belleza_ya_session_${vertical}_v1`;
}

function loadSavedSession(vertical: BusinessVertical): AuthSessionDto | null {
  try {
    const raw = window.sessionStorage.getItem(storageKeyFor(vertical));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSessionDto;
    return parsed.user.vertical === vertical ? parsed : null;
  } catch {
    return null;
  }
}

function saveSession(vertical: BusinessVertical, session: AuthSessionDto): void {
  try { window.sessionStorage.setItem(storageKeyFor(vertical), JSON.stringify(session)); } catch { /* ignore */ }
}

export function useBarberWorkspace(vertical: BusinessVertical) {
  const [session, setSession] = useState<AuthSessionDto | null>(() => loadSavedSession(vertical));
  const [workspace, setWorkspace] = useState<BarberWorkspaceData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<DataSourceMode>(() => apiClient.getSourceMode());

  const refreshWorkspace = useCallback(async (auth: AuthSessionDto) => {
    try {
      const data = await apiClient.getWorkspace(auth);
      setWorkspace(data);
      if (data.viewer.role !== auth.user.role) {
        const updated = { ...auth, user: { ...auth.user, ...data.viewer } };
        setSession(updated);
        saveSession(vertical, updated);
      }
      setMode(apiClient.getSourceMode());
      setNotice(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'No pudimos actualizar el panel.');
      if (isSessionExpired(err)) {
        setSession(null);
        try { window.sessionStorage.removeItem(storageKeyFor(vertical)); } catch { /* ignore */ }
      }
    }
  }, [vertical]);

  const runAction = useCallback(async (work: () => Promise<unknown>): Promise<void> => {
    setNotice(null);
    try {
      await work();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'No pudimos guardar el cambio.');
    }
  }, []);

  const retry = (): void => {
    if (session) void refreshWorkspace(session);
  };

  useEffect(() => {
    if (!session) {
      setWorkspace(null);
      return;
    }
    void refreshWorkspace(session);
    return apiClient.subscribe(() => {
      void refreshWorkspace(session);
    });
  }, [session, refreshWorkspace]);

  const authenticate = (next: AuthSessionDto): void => {
    setNotice(null);
    setSession(next);
    saveSession(vertical, next);
  };

  const logout = (): void => {
    setSession(null);
    setWorkspace(null);
    try { window.sessionStorage.removeItem(storageKeyFor(vertical)); } catch { /* ignore */ }
  };

  return { session, workspace, mode, notice, retry, runAction, authenticate, logout };
}
