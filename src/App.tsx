import React, { Suspense, lazy, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Category, Priority, TodoItem, ThemeMode } from './types';
import { CategoryTabs } from './components/CategoryTabs';
import { TodoListView } from './components/TodoListView';
import { QuickAddBar, QuickAddBarHandle } from './components/QuickAddBar';
import { Menu } from './components/Menu';
import {
  THEME_CACHE_KEY,
  loadDataInBackground,
  persistDataInBackground,
  pruneExpiredCompletedItems,
} from './storage/todoStore';

const APP_PUBLIC_URL = 'https://fukimemo.vercel.app/';

// Lazy-load secondary modal chunks so initial screen JS stays minimal
const Tutorial = lazy(() => import('./components/Tutorial'));
const ShareModal = lazy(() => import('./components/ShareModal'));
const NotesModal = lazy(() => import('./components/NotesModal'));

function getInitialThemeMode(): ThemeMode {
  try {
    const cached = localStorage.getItem(THEME_CACHE_KEY);
    if (cached === 'light' || cached === 'dark' || cached === 'system') {
      return cached;
    }
  } catch {
    // ignore
  }
  return 'system';
}

function scheduleAfterFirstPaint(callback: () => void): () => void {
  let executed = false;
  const run = () => {
    if (executed) return;
    executed = true;
    callback();
  };

  const rafId = window.requestAnimationFrame(() => {
    setTimeout(run, 0);
  });
  const fallbackTimer = window.setTimeout(run, 32);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(fallbackTimer);
  };
}

function scheduleIdle(callback: () => void): () => void {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    const win = window as Window & {
      requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback: (id: number) => void;
    };
    const id = win.requestIdleCallback(callback, { timeout: 1000 });
    return () => win.cancelIdleCallback(id);
  }
  const timer = globalThis.setTimeout(callback, 120);
  return () => globalThis.clearTimeout(timer);
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  urgent: 1,
  medium: 2,
  later: 3,
};

export default function App() {
  const [items, setItems] = useState<TodoItem[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);
  const [isCompletedReady, setIsCompletedReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState<Category>('todo');
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [isDarkEffective, setIsDarkEffective] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('theme-dark')
  );

  // Secondary modals state
  const [showTutorial, setShowTutorial] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const hasHydratedRef = useRef(false);
  const pendingSaveRef = useRef<{ items: TodoItem[]; themeMode: ThemeMode } | null>(null);
  const quickAddRef = useRef<QuickAddBarHandle>(null);

  // System Dark Mode Detection
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const updateTheme = () => {
      setIsDarkEffective(themeMode === 'system' ? mediaQuery.matches : themeMode === 'dark');
    };
    updateTheme();
    mediaQuery.addEventListener('change', updateTheme);
    return () => mediaQuery.removeEventListener('change', updateTheme);
  }, [themeMode]);

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkEffective) {
      root.classList.add('theme-dark');
      document.body.classList.add('theme-dark');
    } else {
      root.classList.remove('theme-dark');
      document.body.classList.remove('theme-dark');
    }
  }, [isDarkEffective]);

  // Phase 2: Background data loading AFTER initial screen paints
  useEffect(() => {
    let cancelled = false;
    let cancelIdleCompleted: (() => void) | undefined;
    let cancelIdlePrefetch: (() => void) | undefined;

    const cancelPaintWait = scheduleAfterFirstPaint(async () => {
      const loaded = await loadDataInBackground();
      if (cancelled) return;

      hasHydratedRef.current = true;
      setItems(loaded.items);
      setThemeMode(loaded.themeMode);
      setIsHydrating(false);

      // Defer completed-items section & secondary modal chunk prefetching to idle frames
      cancelIdleCompleted = scheduleIdle(() => {
        if (!cancelled) setIsCompletedReady(true);
      });

      cancelIdlePrefetch = scheduleIdle(() => {
        if (cancelled) return;
        void import('./components/MenuDrawer');
        void import('./components/Tutorial');
        void import('./components/NotesModal');
        void import('./components/ShareModal');
      });
    });

    return () => {
      cancelled = true;
      cancelPaintWait();
      cancelIdleCompleted?.();
      cancelIdlePrefetch?.();
    };
  }, []);

  // Automatically purge completed items older than 3 days while the app stays open
  useEffect(() => {
    const runPrune = () => {
      if (!hasHydratedRef.current) return;
      setItems((prev) => {
        const { items: next, prunedCount } = pruneExpiredCompletedItems(prev);
        return prunedCount > 0 ? next : prev;
      });
    };

    const intervalId = window.setInterval(runPrune, 15 * 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runPrune();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Background debounced save (never blocks UI clicks)
  useEffect(() => {
    if (!hasHydratedRef.current) return;

    const payload = { items, themeMode };
    pendingSaveRef.current = payload;

    const timer = window.setTimeout(() => {
      if (pendingSaveRef.current) {
        void persistDataInBackground(pendingSaveRef.current);
        pendingSaveRef.current = null;
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [items, themeMode]);

  // Ensure pending edits flush if the user leaves/hides the page
  useEffect(() => {
    const flushPending = () => {
      if (pendingSaveRef.current) {
        void persistDataInBackground(pendingSaveRef.current);
        pendingSaveRef.current = null;
      }
    };
    window.addEventListener('pagehide', flushPending);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPending);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Single-pass pre-sorted buckets so switching between 「やること」 and 「買うもの」 is O(1)
  const buckets = useMemo(() => {
    const todoActive: TodoItem[] = [];
    const todoCompleted: TodoItem[] = [];
    const shoppingActive: TodoItem[] = [];
    const shoppingCompleted: TodoItem[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.category === 'shopping') {
        if (item.completed) shoppingCompleted.push(item);
        else shoppingActive.push(item);
      } else {
        if (item.completed) todoCompleted.push(item);
        else todoActive.push(item);
      }
    }

    const sortActive = (a: TodoItem, b: TodoItem) => {
      const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
    };

    const sortCompleted = (a: TodoItem, b: TodoItem) => {
      const tA = a.completedAt || '';
      const tB = b.completedAt || '';
      return tB < tA ? -1 : tB > tA ? 1 : 0;
    };

    todoActive.sort(sortActive);
    shoppingActive.sort(sortActive);
    todoCompleted.sort(sortCompleted);
    shoppingCompleted.sort(sortCompleted);

    return { todoActive, todoCompleted, shoppingActive, shoppingCompleted };
  }, [items]);

  // Handlers
  const handleToggleComplete = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextCompleted = !item.completed;
        return {
          ...item,
          completed: nextCompleted,
          completedAt: nextCompleted ? nowIso : null,
        };
      })
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleAddTodo = useCallback(
    (data: { title: string; category: Category; priority: Priority }) => {
      const newItem: TodoItem = {
        id: crypto.randomUUID(),
        title: data.title,
        category: data.category,
        priority: data.priority,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [...prev, newItem]);
      // Switch to target category if added to the other list so the user immediately sees it
      setActiveCategory(data.category);
    },
    []
  );

  const handleUpdateTodo = useCallback(
    (data: { id: string; title: string; category: Category; priority: Priority }) => {
      setItems((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                title: data.title,
                category: data.category,
                priority: data.priority,
              }
            : item
        )
      );
    },
    []
  );

  const handleFocusAdd = useCallback(() => {
    quickAddRef.current?.focus();
  }, []);

  const handleClearCompleted = useCallback((category: Category) => {
    setItems((prev) => prev.filter((item) => !(item.category === category && item.completed)));
  }, []);

  const handleMoveCategory = useCallback((id: string, newCategory: Category) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, category: newCategory } : item))
    );
  }, []);

  const handleClearAll = useCallback(() => {
    setItems([]);
  }, []);

  const today = useMemo(() => {
    const d = new Date();
    const dateStr = d.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).replace(/\//g, '.');
    const dayStr = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
    return { dateStr, dayStr };
  }, []);

  const currentActiveItems =
    activeCategory === 'todo' ? buckets.todoActive : buckets.shoppingActive;
  const currentCompletedItems =
    activeCategory === 'todo' ? buckets.todoCompleted : buckets.shoppingCompleted;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] selection:bg-[var(--text-primary)] selection:text-[var(--bg-primary)] pb-36">
      {/* Top Header - Apple / Stripe Style Flat Header */}
      <header className="w-full border-b border-[var(--line-border)] bg-[var(--bg-primary)]">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              ふきメモ
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right text-xs text-[var(--text-secondary)] font-mono hidden sm:block">
              <span>{today.dateStr}</span>
              <span className="ml-1 text-[var(--text-tertiary)]">({today.dayStr})</span>
            </div>

            <Menu
              themeMode={themeMode}
              onChangeThemeMode={setThemeMode}
              onClearAll={handleClearAll}
              onShowTutorial={() => setShowTutorial(true)}
              onShowShare={() => setShowShare(true)}
              onShowNotes={() => setShowNotes(true)}
            />
          </div>
        </div>
      </header>

      {/* Main Container - Full-width vertical reading flow */}
      <div className="max-w-3xl mx-auto px-5 sm:px-8 pt-5 space-y-6">
        {/* Category Navigation - Flat underline tabs */}
        <CategoryTabs
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          todoCount={buckets.todoActive.length}
          shoppingCount={buckets.shoppingActive.length}
          isHydrating={isHydrating}
        />

        {/* Content Section - Instant 0ms switching */}
        <main className="w-full">
          <TodoListView
            category={activeCategory}
            activeItems={currentActiveItems}
            completedItems={currentCompletedItems}
            isHydrating={isHydrating}
            isCompletedReady={isCompletedReady}
            onToggleComplete={handleToggleComplete}
            onDelete={handleDelete}
            onUpdate={handleUpdateTodo}
            onFocusAdd={handleFocusAdd}
            onClearCompleted={handleClearCompleted}
            onMoveCategory={handleMoveCategory}
          />
        </main>
      </div>

      {/* Always-Ready Ergonomic Bottom Quick-Add Bar */}
      <QuickAddBar
        ref={quickAddRef}
        activeCategory={activeCategory}
        onAdd={handleAddTodo}
      />

      {/* Lazy-loaded Secondary Modals */}
      {showTutorial && (
        <Suspense fallback={null}>
          <Tutorial
            isOpen={showTutorial}
            onClose={() => setShowTutorial(false)}
          />
        </Suspense>
      )}

      {showShare && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={showShare}
            onClose={() => setShowShare(false)}
            url={APP_PUBLIC_URL}
          />
        </Suspense>
      )}

      {showNotes && (
        <Suspense fallback={null}>
          <NotesModal
            isOpen={showNotes}
            onClose={() => setShowNotes(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
