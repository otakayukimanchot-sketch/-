import React, { useState, useRef, useEffect } from 'react';
import { Check, Trash2, Edit3, MoreHorizontal, ArrowRightLeft } from 'lucide-react';
import { TodoItem, Category, Priority, CATEGORY_INFO, PRIORITY_INFO } from '../types';

interface TodoItemRowProps {
  item: TodoItem;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (data: { id: string; title: string; category: Category; priority: Priority }) => void;
  onMoveCategory?: (id: string, newCategory: Category) => void;
}

const PRIORITIES: Priority[] = ['urgent', 'medium', 'later'];

function formatCompletedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return `${date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })} 完了`;
  }
  return `${date.getMonth() + 1}/${date.getDate()} 完了`;
}

export const TodoItemRow: React.FC<TodoItemRowProps> = React.memo(({
  item,
  onToggleComplete,
  onDelete,
  onUpdate,
  onMoveCategory,
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(item.title);
  const [editPriority, setEditPriority] = useState<Priority>(item.priority);
  const [editCategory, setEditCategory] = useState<Category>(item.category);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      setEditTitle(item.title);
      setEditPriority(item.priority);
      setEditCategory(item.category);
      requestAnimationFrame(() => {
        editInputRef.current?.focus();
      });
    }
  }, [isEditing, item.title, item.priority, item.category]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    onUpdate({
      id: item.id,
      title: trimmed,
      category: editCategory,
      priority: editPriority,
    });
    setIsEditing(false);
  };

  const renderPriorityMarker = () => {
    if (item.completed) return null;
    switch (item.priority) {
      case 'urgent':
        return (
          <span className="text-xs font-semibold text-[var(--accent-urgent)] flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-urgent)]" />
            やばめ
          </span>
        );
      case 'medium':
        return (
          <span className="text-xs font-normal text-[var(--text-secondary)] flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-secondary)] opacity-60" />
            そこそこ
          </span>
        );
      case 'later':
      default:
        return (
          <span className="text-xs font-normal text-[var(--text-tertiary)] flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full border border-[var(--text-tertiary)] bg-transparent" />
            後で
          </span>
        );
    }
  };

  if (isEditing) {
    return (
      <form
        onSubmit={handleSaveEdit}
        className="w-full py-4 border-b border-[var(--text-primary)] space-y-3 bg-[var(--bg-secondary)]/50 px-2 anim-fade-in"
      >
        <input
          ref={editInputRef}
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setIsEditing(false);
          }}
          maxLength={120}
          enterKeyHint="done"
          className="w-full py-1.5 bg-transparent border-b border-[var(--line-border)] focus:border-[var(--text-primary)] text-[16px] text-[var(--text-primary)] outline-none"
        />

        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Priority */}
          <div className="flex items-center gap-1">
            {PRIORITIES.map((pKey) => {
              const selected = editPriority === pKey;
              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => setEditPriority(pKey)}
                  className={`min-h-[34px] px-2.5 text-xs transition-colors cursor-pointer ${
                    selected
                      ? pKey === 'urgent'
                        ? 'text-[var(--accent-urgent)] font-semibold bg-[var(--bg-primary)] border border-[var(--accent-urgent)]'
                        : 'text-[var(--text-primary)] font-semibold bg-[var(--bg-primary)] border border-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  {PRIORITY_INFO[pKey].label}
                </button>
              );
            })}
          </div>

          {/* Category */}
          <div className="flex items-center gap-2 text-xs">
            {(['todo', 'shopping'] as Category[]).map((catKey) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setEditCategory(catKey)}
                className={`min-h-[34px] px-2 transition-colors cursor-pointer ${
                  editCategory === catKey
                    ? 'text-[var(--text-primary)] font-semibold underline underline-offset-4'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {CATEGORY_INFO[catKey].title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={!editTitle.trim()}
            className="px-4 py-1.5 text-xs font-semibold bg-[var(--text-primary)] text-[var(--bg-primary)] disabled:opacity-30 cursor-pointer"
          >
            保存
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`list-row-perf group w-full flex items-start justify-between py-4 border-b border-[var(--line-subtle)] transition-colors duration-150 ${
        item.completed
          ? 'text-[var(--text-tertiary)]'
          : 'text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/50'
      }`}
    >
      {/* Left: Flat Minimal Checkbox & Content */}
      <div className="flex items-start gap-3.5 flex-1 min-w-0 pr-3">
        {/* Touch Target (>= 44px) */}
        <button
          type="button"
          onClick={() => onToggleComplete(item.id)}
          aria-label={item.completed ? '未完了に戻す' : '完了にする'}
          className="w-10 h-10 -ml-2 -mt-2 flex items-center justify-center shrink-0 cursor-pointer text-[var(--text-primary)]"
        >
          <div
            className={`w-4.5 h-4.5 rounded-sm flex items-center justify-center transition-colors duration-150 ${
              item.completed
                ? 'bg-[var(--text-secondary)] text-[var(--bg-primary)]'
                : 'border border-[var(--line-border)] hover:border-[var(--text-primary)] bg-transparent'
            }`}
          >
            {item.completed && <Check size={12} strokeWidth={3} />}
          </div>
        </button>

        {/* Text Details */}
        <div
          onClick={() => onToggleComplete(item.id)}
          className="flex-1 min-w-0 cursor-pointer select-none space-y-1"
        >
          <div className="flex items-center gap-2.5">
            {renderPriorityMarker()}
            {item.completed && item.completedAt && (
              <span className="text-[11px] text-[var(--text-tertiary)] font-mono">
                {formatCompletedAt(item.completedAt)}
              </span>
            )}
          </div>

          <p
            className={`text-[15px] sm:text-[16px] leading-relaxed break-words font-normal tracking-tight transition-colors duration-150 ${
              item.completed
                ? 'line-through text-[var(--text-tertiary)] font-light'
                : item.priority === 'urgent'
                ? 'text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {item.title}
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1 shrink-0 pt-0.5">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          aria-label="編集"
          title="編集"
          className="w-9 h-9 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors opacity-70 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
        >
          <Edit3 size={15} />
        </button>

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label="削除"
          title="削除"
          className="w-9 h-9 flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-500 transition-colors opacity-70 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
        >
          <Trash2 size={15} />
        </button>

        {onMoveCategory && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-label="その他"
              className="w-9 h-9 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors sm:hidden cursor-pointer"
            >
              <MoreHorizontal size={15} />
            </button>

            {showOptions && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowOptions(false)}
                />
                <div className="absolute right-0 top-9 z-30 w-36 bg-[var(--bg-primary)] border border-[var(--line-border)] py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOptions(false);
                      onMoveCategory(item.id, item.category === 'todo' ? 'shopping' : 'todo');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowRightLeft size={13} />
                    <span>{item.category === 'todo' ? '買うものへ移動' : 'やることへ移動'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOptions(false);
                      onDelete(item.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-[var(--bg-secondary)] text-red-500 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>削除する</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

TodoItemRow.displayName = 'TodoItemRow';
