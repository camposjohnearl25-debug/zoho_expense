import { createSeedDatabase, type MockDatabase } from './seed';

const DB_KEY = 'rare-expense-db-v1';

let memoryDb: MockDatabase | null = null;
const listeners = new Set<() => void>();

export function getDb(): MockDatabase {
  if (memoryDb) return memoryDb;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      memoryDb = JSON.parse(raw) as MockDatabase;
      return memoryDb;
    }
  } catch {
    // ignore storage errors
  }
  memoryDb = createSeedDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: MockDatabase): void {
  memoryDb = db;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
  listeners.forEach((cb) => cb());
}

export function mutateDb(fn: (db: MockDatabase) => void): MockDatabase {
  const db = getDb();
  fn(db);
  saveDb(db);
  return db;
}

export function resetDb(): MockDatabase {
  memoryDb = createSeedDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function subscribeDb(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
