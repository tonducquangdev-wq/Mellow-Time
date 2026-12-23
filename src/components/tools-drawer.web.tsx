import { useEffect, useRef } from 'react';
import type { ToolsDrawerProps } from './tools-drawer';
import styles from './tools-drawer.module.css';

export default function ToolsDrawer({ open, onClose, children }: ToolsDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!open || !node) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    close.current?.focus();
    return () => {
      node.close();
      trigger?.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog ref={dialog} className={styles.drawer} aria-labelledby="mellow-tools-title" onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={styles.sheet}>
        <header className={styles.header}>
          <h2 id="mellow-tools-title">Công cụ</h2>
          <button ref={close} type="button" className={styles.close} aria-label="Đóng công cụ" onClick={onClose}>×</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
