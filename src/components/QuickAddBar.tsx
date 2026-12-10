import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { ArrowUp, X } from 'lucide-react';
import { Category, Priority, CATEGORY_INFO, PRIORITY_INFO } from '../types';

export interface QuickAddBarHandle {
  focus: () => void;
}

interface QuickAddBarProps {
  activeCategory: Category;
  onAdd: (data: { title: string; category: Category; priority: Priority }) => void;
}

const PRIORITIES: Priority[] = ['urgent', 'medium', 'later'];

export const QuickAddBar = forwardRef<QuickAddBarHandle, QuickAddBarProps>(
  ({ activeCategory, onAdd }, ref) => {
    const [title, setTitle] = useState('');
    const [priority, setPriority] = useState<Priority>('medium');
    const [targetCategory, setTargetCategory] = useState<Category>(activeCategory);
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync targetCategory when user switches top category tabs while not actively editing text
    useEffect(() => {
      if (!title.trim()) {
        setTargetCategory(activeCategory);
      }
    }, [activeCategory, title]);

    useImperativeHandle(ref, () => ({
      focus: () => {
        inputRef.current?.focus();
      },
    }));

    // Global keyboard shortcut ('/' or 'n') to jump straight into adding an item
    useEffect(() => {
      const handleGlobalKey = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable)
        ) {
          return;
        }
        if (e.key === '/' || e.key === 'n') {
          e.preventDefault();
          inputRef.current?.focus();
        }
      };
      window.addEventListener('keydown', handleGlobalKey);
      return () => window.removeEventListener('keydown', handleGlobalKey);
    }, []);

    const isExpanded = isFocused || title.length > 0;

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = title.trim();
      if (!trimmed) return;

      onAdd({
        title: trimmed,
        category: targetCategory,
        priority,
      });

      setTitle('');
      setPriority('medium');
      // Keep focus for rapid multi-item entry
      inputRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        setTitle('');
        inputRef.current?.blur();
        setIsFocused(false);
      }
    };

    const handleBlur = (e: React.FocusEvent) => {
      const nextFocus = e.relatedTarget as Node | null;
      if (containerRef.current && nextFocus && containerRef.current.contains(nextFocus)) {
        return;
      }
      setIsFocused(false);
    };

    return (
      <div
        ref={containerRef}
        onBlur={handleBlur}
        className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-primary)]/95 backdrop-blur-md border-t border-[var(--line-border)] pb-[env(safe-area-inset-bottom)]"
      >
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto px-5 sm:px-8"
        >
          {/* Ergonomic 1-Tap Priority & Category Controls (visible while typing/focused) */}
          {isExpanded && (
            <div className="pt-2.5 pb-2 border-b border-[var(--line-subtle)] flex items-center justify-between gap-2 flex-wrap anim-fade-in">
              {/* 1-Tap Priority Selector */}
              <div className="flex items-center gap-1" role="group" aria-label="重要度を選択">
                {PRIORITIES.map((pKey) => {
                  const isSelected = priority === pKey;
                  const label = PRIORITY_INFO[pKey].label;
                  return (
                    <button
                      key={pKey}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setPriority(pKey)}
                      className={`min-h-[36px] px-2.5 py-1 text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? pKey === 'urgent'
                            ? 'text-[var(--accent-urgent)] font-semibold bg-[var(--bg-secondary)]'
                            : 'text-[var(--text-primary)] font-semibold bg-[var(--bg-secondary)]'
                          : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          pKey === 'urgent'
                            ? 'bg-[var(--accent-urgent)]'
                            : pKey === 'medium'
                            ? 'bg-current opacity-70'
                            : 'border border-current bg-transparent'
                        }`}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Category Toggle */}
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-2 border-l border-[var(--line-border)] pl-3">
                  {(['todo', 'shopping'] as Category[]).map((catKey) => {
                    const selected = targetCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setTargetCategory(catKey)}
                        className={`min-h-[36px] px-1.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'text-[var(--text-primary)] font-semibold underline underline-offset-4'
                            : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
                        }`}
                      >
                        {CATEGORY_INFO[catKey].title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Always-accessible Thumb-Zone Input Row */}
          <div className="h-14 flex items-center gap-3">
            <input
              ref={inputRef}
              type="text"
              value={title}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                targetCategory === 'todo'
                  ? '＋ やることを入力して追加...'
                  : '＋ 買うものを入力して追加...'
              }
              maxLength={120}
              enterKeyHint="done"
              aria-label="新しい項目を追加"
              className="flex-1 min-w-0 h-11 bg-transparent text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none"
            />

            {title.length > 0 && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setTitle('');
                  inputRef.current?.focus();
                }}
                aria-label="入力をクリア"
                className="w-9 h-9 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              disabled={!title.trim()}
              onMouseDown={(e) => e.preventDefault()}
              aria-label="追加する"
              className={`min-h-[40px] px-3.5 flex items-center justify-center gap-1.5 text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                title.trim()
                  ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-90 active:scale-95'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)] cursor-default'
              }`}
            >
              <ArrowUp size={15} strokeWidth={2.5} />
              <span>追加</span>
            </button>
          </div>
        </form>
      </div>
    );
  }
);

QuickAddBar.displayName = 'QuickAddBar';
