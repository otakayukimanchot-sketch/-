import React, { useState } from 'react';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Category, Priority, TodoItem, CATEGORY_INFO } from '../types';
import { TodoItemRow } from './TodoItemRow';

interface TodoListViewProps {
  category: Category;
  activeItems: TodoItem[];
  completedItems: TodoItem[];
  isHydrating: boolean;
  isCompletedReady: boolean;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (data: { id: string; title: string; category: Category; priority: Priority }) => void;
  onFocusAdd: () => void;
  onClearCompleted: (category: Category) => void;
  onMoveCategory: (id: string, newCategory: Category) => void;
}

export const TodoListView: React.FC<TodoListViewProps> = React.memo(({
  category,
  activeItems,
  completedItems,
  isHydrating,
  isCompletedReady,
  onToggleComplete,
  onDelete,
  onUpdate,
  onFocusAdd,
  onClearCompleted,
  onMoveCategory,
}) => {
  const [showCompleted, setShowCompleted] = useState(true);
  const info = CATEGORY_INFO[category];

  return (
    <div className="w-full space-y-8">
      {/* Category Section Header: Flat editorial typography */}
      <section className="pt-2 pb-4 border-b border-[var(--line-border)] flex items-end justify-between flex-wrap gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {info.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {info.subtitle}
          </p>
        </div>

        <div className="text-right text-xs text-[var(--text-secondary)] font-mono tabular-nums">
          {isHydrating ? (
            <span className="text-[var(--text-tertiary)]">読み込み中...</span>
          ) : (
            <>
              <span>未完了 {activeItems.length} 件</span>
              {completedItems.length > 0 && (
                <span> · 完了 {completedItems.length} 件</span>
              )}
            </>
          )}
        </div>
      </section>

      {/* Active Items: Direct flat full-width list */}
      <section className="w-full">
        {isHydrating ? (
          <div className="w-full divide-y divide-[var(--line-subtle)] border-t border-[var(--line-subtle)]" aria-busy="true" aria-label="データ読み込み中">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="py-4 flex items-start gap-3.5 animate-pulse">
                <div className="w-4.5 h-4.5 mt-0.5 border border-[var(--line-border)] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-12 bg-[var(--bg-secondary)]" />
                  <div className="h-4 w-2/3 bg-[var(--bg-secondary)]" />
                </div>
              </div>
            ))}
          </div>
        ) : activeItems.length > 0 ? (
          <div className="w-full divide-y divide-[var(--line-subtle)] border-t border-[var(--line-subtle)] anim-fade-in">
            {activeItems.map((item) => (
              <TodoItemRow
                key={item.id}
                item={item}
                onToggleComplete={onToggleComplete}
                onDelete={onDelete}
                onUpdate={onUpdate}
                onMoveCategory={onMoveCategory}
              />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center space-y-4 anim-fade-in">
            <p className="text-base font-normal text-[var(--text-secondary)]">
              現在、登録されている項目はありません
            </p>
            <button
              type="button"
              onClick={onFocusAdd}
              className="text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:opacity-75 transition-opacity cursor-pointer"
            >
              下の入力欄から追加する
            </button>
          </div>
        )}
      </section>

      {/* Completed Items Section: Hydrated smoothly in background after active items */}
      {isCompletedReady && completedItems.length > 0 && (
        <section className="w-full pt-8 mt-12 border-t border-[var(--line-border)] space-y-4 anim-fade-in">
          <div className="flex items-center justify-between gap-2 py-1 flex-wrap">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowCompleted((prev) => !prev)}
                className="flex items-center gap-1.5 font-semibold tracking-wider uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>完了済み ({completedItems.length})</span>
                {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
              <span className="text-[11px] text-[var(--text-tertiary)]">
                3日後に自動削除
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (confirm('完了済みの項目をすべて削除してもよろしいですか？')) {
                  onClearCompleted(category);
                }
              }}
              className="text-xs text-[var(--text-tertiary)] hover:text-red-500 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>完了を消去</span>
            </button>
          </div>

          {showCompleted && (
            <div className="w-full divide-y divide-[var(--line-subtle)] border-t border-[var(--line-subtle)] opacity-70">
              {completedItems.map((item) => (
                <TodoItemRow
                  key={item.id}
                  item={item}
                  onToggleComplete={onToggleComplete}
                  onDelete={onDelete}
                  onUpdate={onUpdate}
                  onMoveCategory={onMoveCategory}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
});

TodoListView.displayName = 'TodoListView';
