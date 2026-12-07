import React from 'react';
import { Category, CATEGORY_INFO } from '../types';

interface CategoryTabsProps {
  activeCategory: Category;
  onSelectCategory: (category: Category) => void;
  todoCount: number;
  shoppingCount: number;
  isHydrating?: boolean;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = React.memo(({
  activeCategory,
  onSelectCategory,
  todoCount,
  shoppingCount,
  isHydrating = false,
}) => {
  const tabs = [
    {
      key: 'todo' as Category,
      title: CATEGORY_INFO.todo.title,
      count: todoCount,
    },
    {
      key: 'shopping' as Category,
      title: CATEGORY_INFO.shopping.title,
      count: shoppingCount,
    },
  ];

  return (
    <nav
      aria-label="カテゴリー切替"
      className="w-full border-b border-[var(--line-border)] flex items-center gap-8 text-sm"
    >
      {tabs.map((tab) => {
        const isSelected = activeCategory === tab.key;

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectCategory(tab.key)}
            className={`relative pb-3 pt-2 font-medium tracking-tight transition-colors duration-150 flex items-center gap-2 cursor-pointer select-none ${
              isSelected
                ? 'text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="text-base sm:text-lg">{tab.title}</span>

            <span className="text-xs font-mono tabular-nums text-[var(--text-tertiary)] min-w-[1ch]">
              {isHydrating ? '·' : tab.count}
            </span>

            <span
              aria-hidden="true"
              className={`absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--text-primary)] transition-transform duration-150 origin-left ${
                isSelected ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
});

CategoryTabs.displayName = 'CategoryTabs';
