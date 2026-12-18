import { useCallback, useEffect, useState } from 'react';
import {
  UserRole,
  type AuthSessionDto,
  type BusinessVertical,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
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

export function useBarberWorkspace(vertical: BusinessVertical) {
  const [tenants, setTenants] = useState<readonly TenantPublicSummary[]>([]);
  const [session, setSession] = useState<AuthSessionDto | null>(() => loadSavedSession(vertical));
  const [workspace, setWorkspace] = useState<BarberWorkspaceData | null>(null);
  const [mode, setMode] = useState<DataSourceMode>(() => apiClient.getSourceMode());

  useEffect(() => {
    apiClient.listTenants(vertical).then((list) => {
      setTenants(list);
      setMode(apiClient.getSourceMode());
    }).catch(() => { /* fallback safe */ });
  }, [vertical]);

  const refreshWorkspace = useCallback(async (auth: AuthSessionDto) => {
    const staffFilter = auth.user.role === UserRole.OWNER ? undefined : auth.user.id;
    const data = await apiClient.getWorkspace(auth, staffFilter);
    setWorkspace(data);
    setMode(apiClient.getSourceMode());
  }, []);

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
    setSession(next);
    try { window.sessionStorage.setItem(storageKeyFor(vertical), JSON.stringify(next)); } catch { /* ignore */ }
  };

  const logout = (): void => {
    setSession(null);
    setWorkspace(null);
    try { window.sessionStorage.removeItem(storageKeyFor(vertical)); } catch { /* ignore */ }
  };

  return { tenants, session, workspace, mode, authenticate, logout };
}
