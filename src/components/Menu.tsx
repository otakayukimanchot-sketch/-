import React, { Suspense, lazy, useState } from 'react';
import { Menu as MenuIcon } from 'lucide-react';
import { ThemeMode } from '../types';

const LazyMenuDrawer = lazy(() => import('./MenuDrawer'));

interface MenuProps {
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onClearAll: () => void;
  onShowTutorial: () => void;
  onShowShare: () => void;
  onShowNotes: () => void;
}

export const Menu: React.FC<MenuProps> = React.memo(({
  themeMode,
  onChangeThemeMode,
  onClearAll,
  onShowTutorial,
  onShowShare,
  onShowNotes,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="メニュー"
        className="w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        id="menu-btn"
      >
        <MenuIcon size={20} strokeWidth={1.75} />
      </button>

      {isOpen && (
        <Suspense fallback={null}>
          <LazyMenuDrawer
            themeMode={themeMode}
            onChangeThemeMode={onChangeThemeMode}
            onClearAll={onClearAll}
            onShowTutorial={onShowTutorial}
            onShowShare={onShowShare}
            onShowNotes={onShowNotes}
            onClose={() => setIsOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
});

Menu.displayName = 'Menu';
