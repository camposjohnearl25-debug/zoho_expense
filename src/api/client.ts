import { useUIStore } from '@/src/store/ui';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function withLatency<T>(fn: () => T, extraMs = 0): Promise<T> {
  const { offline, simLatencyMs } = useUIStore.getState();
  if (offline) {
    throw new ApiError(0, 'OFFLINE', 'Offline. Changes will save when you reconnect.');
  }
  const jitter = Math.floor(Math.random() * 140);
  const wait = Math.max(40, simLatencyMs + jitter + extraMs);
  await new Promise((r) => setTimeout(r, wait));
  return fn();
}

export function triggerSyncTransition(
  entityType: 'expense' | 'report' | 'trip' | 'advance',
  entityId: string,
  entityLabel: string,
  onMutateState: (state: 'queued' | 'syncing' | 'synced' | 'failed', errCode?: string, errMsg?: string) => void
): void {
  const { simFailNextSync, setSimFailNextSync, pushToast } = useUIStore.getState();
  const shouldFail = simFailNextSync || Math.random() < 0.04;
  if (simFailNextSync) setSimFailNextSync(false);

  onMutateState('queued');
  setTimeout(() => {
    onMutateState('syncing');
    setTimeout(() => {
      if (shouldFail) {
        onMutateState('failed', '44_RATE_LIMIT', `Zoho API rate limit hit while pushing ${entityLabel}. Queued for retry.`);
        pushToast(`Sync failed for ${entityLabel}. Check Sync Center.`);
      } else {
        onMutateState('synced');
      }
    }, 1100);
  }, 700);
}
