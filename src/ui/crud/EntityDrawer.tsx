import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '..';

interface EntityDrawerProps {
  open: boolean;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  onSave?: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  saveLabel?: string;
  saving?: boolean;
  disableSave?: boolean;
}

export function EntityDrawer({
  open,
  title,
  subtitle,
  children,
  onClose,
  onSave,
  onDelete,
  deleteLabel = 'Delete',
  saveLabel = 'Save',
  saving,
  disableSave,
}: EntityDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-slate-900/20" onClick={onClose} />
      <aside className="w-full max-w-xl bg-surface shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-text">{title}</h2>
            {subtitle ? <div className="mt-1 text-sm text-muted">{subtitle}</div> : null}
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="h-[calc(100vh-160px)] overflow-y-auto px-6 py-6">{children}</div>
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <div>
            {onDelete ? (
              <Button variant="ghost" onClick={onDelete}>
                {deleteLabel}
              </Button>
            ) : (
              <span />
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            {onSave ? (
              <Button onClick={onSave} disabled={disableSave || saving}>
                {saving ? 'Saving…' : saveLabel}
              </Button>
            ) : null}
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
