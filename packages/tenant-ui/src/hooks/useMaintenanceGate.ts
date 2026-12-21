import { useCallback, useEffect, useState } from 'react';
import type { MaintenanceStatusDto } from '@belleza-ya/shared';
import {
  fetchMaintenanceStatus,
  getMaintenanceNotice,
  isApiConfigured,
  subscribeMaintenance,
} from '../services/api-transport.js';

export interface MaintenanceGateState {
  readonly checking: boolean;
  readonly maintenance: MaintenanceStatusDto | null;
  readonly recheck: () => Promise<void>;
}

/** Hard route gate checking server-side maintenance status before mounting operational routes. */
export function useMaintenanceGate(): MaintenanceGateState {
  const apiConfigured = isApiConfigured();
  const [checking, setChecking] = useState<boolean>(apiConfigured);
  const [maintenance, setMaintenance] = useState<MaintenanceStatusDto | null>(() => getMaintenanceNotice());

  const recheck = useCallback(async () => {
    if (!apiConfigured) {
      setChecking(false);
      setMaintenance(null);
      return;
    }
    setChecking(true);
    try {
      const status = await fetchMaintenanceStatus();
      setMaintenance(status?.active ? status : null);
    } finally {
      setChecking(false);
    }
  }, [apiConfigured]);

  useEffect(() => {
    const unsubscribe = subscribeMaintenance(() => {
      const current = getMaintenanceNotice();
      setMaintenance(current?.active ? current : null);
    });
    if (apiConfigured) {
      void recheck();
    }
    return unsubscribe;
  }, [apiConfigured, recheck]);

  return { checking, maintenance, recheck };
}
