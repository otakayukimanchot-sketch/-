import { Category, LegacyReminder, Priority, ThemeMode, TodoItem } from '../types';

const DB_NAME = 'fukimemo_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'main';

const LEGACY_STORAGE_KEY = 'fukimemo_data';
const LEGACY_STORAGE_KEY_OLD = 'fukirima_data';
export const THEME_CACHE_KEY = 'fukimemo_theme';

// Completed items are automatically deleted after 3 days
export const COMPLETED_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

export const INITIAL_SAMPLE_ITEMS: TodoItem[] = [
  {
    id: 'sample-1',
    title: '資料を提出する',
    category: 'todo',
    priority: 'urgent',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'sample-2',
    title: 'メールを返信する',
    category: 'todo',
    priority: 'medium',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: 'sample-3',
    title: '部屋を掃除する',
    category: 'todo',
    priority: 'later',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
  {
    id: 'sample-4',
    title: '牛乳・たまご',
    category: 'shopping',
    priority: 'urgent',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: 'sample-5',
    title: 'ティッシュペーパー',
    category: 'shopping',
    priority: 'medium',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: 'sample-6',
    title: 'シャンプーの詰め替え',
    category: 'shopping',
    priority: 'later',
    completed: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
];

export interface PersistedPayload {
  items: TodoItem[];
  themeMode: ThemeMode;
}

/**
 * Removes items that have been marked completed for 3 days or longer.
 */
export function pruneExpiredCompletedItems(
  items: TodoItem[],
  nowMs: number = Date.now()
): { items: TodoItem[]; prunedCount: number } {
  let prunedCount = 0;
  const kept = items.filter((item) => {
    if (!item.completed) return true;
    const refIso = item.completedAt || item.createdAt;
    const completedMs = refIso ? Date.parse(refIso) : NaN;
    if (Number.isNaN(completedMs)) return true;
    if (nowMs - completedMs >= COMPLETED_RETENTION_MS) {
      prunedCount += 1;
      return false;
    }
    return true;
  });
  return { items: kept, prunedCount };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readFromIndexedDB(): Promise<PersistedPayload | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as PersistedPayload) ?? null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(payload: PersistedPayload): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    // Fallback handled by localStorage mirror
  }
}

function migrateRawItems(rawItems: LegacyReminder[]): TodoItem[] {
  return rawItems.map((raw, index) => {
    let priority: Priority = 'medium';
    if (raw.priority) {
      priority = raw.priority;
    } else if (typeof raw.importance === 'number') {
      if (raw.importance >= 70) priority = 'urgent';
      else if (raw.importance >= 35) priority = 'medium';
      else priority = 'later';
    }

    const category: Category = raw.category === 'shopping' ? 'shopping' : 'todo';

    return {
      id: raw.id || `migrated-${index}-${Date.now()}`,
      title: raw.title || raw.text || '無題のメモ',
      category,
      priority,
      completed: !!raw.completed,
      createdAt: raw.createdAt || new Date().toISOString(),
      completedAt: raw.completedAt || null,
    };
  });
}

/**
 * Loads persisted state asynchronously in the background without blocking initial paint,
 * and automatically deletes completed items older than 3 days.
 */
export async function loadDataInBackground(): Promise<PersistedPayload> {
  // 1. Try fast asynchronous IndexedDB read first
  const idbData = await readFromIndexedDB();
  if (idbData && Array.isArray(idbData.items)) {
    const { items, prunedCount } = pruneExpiredCompletedItems(idbData.items);
    const payload: PersistedPayload = {
      items,
      themeMode: idbData.themeMode || 'system',
    };
    if (prunedCount > 0) {
      void persistDataInBackground(payload);
    }
    return payload;
  }

  // 2. Fallback / migrate from localStorage asynchronously
  try {
    const raw =
      localStorage.getItem(LEGACY_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEY_OLD);

    if (raw) {
      const parsed = JSON.parse(raw);
      let themeMode: ThemeMode = 'system';
      if (parsed.themeMode) {
        themeMode = parsed.themeMode;
      } else if (parsed.theme) {
        themeMode = parsed.theme === 'dark' ? 'dark' : 'light';
      }

      const rawItems = parsed.items || parsed.reminders;
      const migrated = Array.isArray(rawItems)
        ? migrateRawItems(rawItems)
        : INITIAL_SAMPLE_ITEMS;

      const { items } = pruneExpiredCompletedItems(migrated);
      const payload: PersistedPayload = { items, themeMode };
      void persistDataInBackground(payload);
      return payload;
    }
  } catch (err) {
    console.error('Failed to migrate storage:', err);
  }

  // 3. First-time user: seed initial sample items
  const initialPayload: PersistedPayload = {
    items: INITIAL_SAMPLE_ITEMS,
    themeMode: 'system',
  };
  void writeToIndexedDB(initialPayload);
  return initialPayload;
}

/**
 * Persists state in the background (IndexedDB + localStorage fallback + theme fast-cache).
 */
export async function persistDataInBackground(payload: PersistedPayload): Promise<void> {
  try {
    localStorage.setItem(THEME_CACHE_KEY, payload.themeMode);
  } catch {
    // ignore quota errors
  }

  await writeToIndexedDB(payload);

  try {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors on very large datasets; IndexedDB holds full state
  }
}
