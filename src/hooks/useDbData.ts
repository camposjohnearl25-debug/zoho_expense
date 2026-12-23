import { useEffect, useState } from 'react';
import { getDb, subscribeDb } from '@/src/api/mock/db';
import type { MockDatabase } from '@/src/api/mock/seed';

export function useDb(): MockDatabase {
  const [, setTick] = useState(0);
  useEffect(() => {
    return subscribeDb(() => setTick((t) => t + 1));
  }, []);
  return getDb();
}
