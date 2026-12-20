import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AccountStatus } from './api';
import { DotsIcon, XIcon } from './icons';

// ---- Toasts -------------------------------------------------------------------------
type Toast = { id: number; kind: 'ok' | 'error' | 'info'; text: string };
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 8000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status">
        {toasts.map((t) => <div key={t.id} className={`toast toast-${t.kind}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

// ---- Modal ----------------------------------------------------------------------------
export function Modal({ title, onClose, children, width = 480 }: { title: string; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width }} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><XIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A one-field form in a modal, e.g. naming a group. */
export function PromptModal({ title, label, initial = '', submitLabel, onSubmit, onClose }: {
  title: string; label: string; initial?: string; submitLabel: string; onSubmit: (v: string) => Promise<void>; onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (!value.trim()) return;
        setBusy(true);
        try { await onSubmit(value.trim()); onClose(); } catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); }
      }}>
        <label className="field"><span>{label}</span><input autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} /></label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !value.trim()}>{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmModal({ title, text, confirmLabel, onConfirm, onClose }: {
  title: string; text: string; confirmLabel: string; onConfirm: () => Promise<void>; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted">{text}</p>
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-danger" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await onConfirm(); onClose(); } catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); }
        }}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

// ---- Dropdown menu ----------------------------------------------------------------------
export type MenuItem = { label: string; onClick: () => void; danger?: boolean; disabled?: boolean } | 'divider';

export function Menu({ items, label = 'More actions' }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button className="dots" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}><DotsIcon /></button>
      {open && (
        <div className="menu-list" role="menu">
          {items.map((it, i) => it === 'divider'
            ? <div key={i} className="menu-divider" />
            : <button key={i} role="menuitem" disabled={it.disabled} className={it.danger ? 'danger' : ''} onClick={() => { setOpen(false); it.onClick(); }}>{it.label}</button>)}
        </div>
      )}
    </div>
  );
}

// ---- Status ------------------------------------------------------------------------------
const STATUS_TEXT: Record<AccountStatus, string> = { connected: 'Connected', needs_reauth: 'Login expired: reconnect', error: 'Problem refreshing the login' };

export function StatusDot({ status, title }: { status: AccountStatus | 'empty'; title?: string }) {
  return <span className={`status-dot status-${status}`} title={title ?? (status === 'empty' ? 'Not connected' : STATUS_TEXT[status])} />;
}
