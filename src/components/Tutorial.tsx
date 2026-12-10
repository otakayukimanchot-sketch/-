import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface TutorialProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Tutorial: React.FC<TutorialProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px] anim-fade-in"
      />

      <div className="relative w-full sm:max-w-lg bg-[var(--bg-primary)] border-t sm:border border-[var(--line-border)] p-6 sm:p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto anim-sheet-in">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--line-border)]">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              使い方ガイド
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              シンプルで直感的なタスク管理
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 text-sm text-[var(--text-primary)] leading-relaxed">
          <section className="space-y-1.5 pb-4 border-b border-[var(--line-subtle)]">
            <h3 className="font-semibold text-xs tracking-wider uppercase text-[var(--text-secondary)]">
              01. カテゴリーの切り替え
            </h3>
            <p className="text-sm">
              画面上部の「やること」と「買うもの」のタブを切り替えることで、それぞれのタスク一覧をその場で即座に表示できます。
            </p>
          </section>

          <section className="space-y-1.5 pb-4 border-b border-[var(--line-subtle)]">
            <h3 className="font-semibold text-xs tracking-wider uppercase text-[var(--text-secondary)]">
              02. 下部バーから素早く追加
            </h3>
            <p className="text-sm">
              画面下部の入力欄にそのまま書き込むだけで追加できます。重要度（やばめ・そこそこ・後で）もワンタップで選べ、連続入力にも対応しています。
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-xs tracking-wider uppercase text-[var(--text-secondary)]">
              03. 完了と3日後の自動削除
            </h3>
            <p className="text-sm">
              チェックをタップすると取り消し線が引かれて「完了済み」へ移動します。完了した項目は3日後に自動で削除されます（それまでは再タップで未完了に戻せます）。
            </p>
          </section>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-[var(--text-primary)] text-[var(--bg-primary)] border border-[var(--text-primary)] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};

export default Tutorial;
