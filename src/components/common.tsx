// Small pieces shared across pages.

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useUiSettings as useSettings } from "../lib/settings.tsx";
import { Check, Copy } from "./icons.tsx";

/** A button that opens a menu below it; closes on outside click and Escape. */
export function Dropdown({
  button,
  children,
  align = "right",
}: {
  button: (open: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="menu-anchor" ref={ref}>
      {button(open, () => setOpen((o) => !o))}
      {open && <div className={`menu${align === "left" ? " left" : ""}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-label={title} style={wide ? { width: "min(560px, 100%)" } : undefined}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** "Type your username to confirm" before something destructive. */
export function ConfirmDialog({
  title,
  text,
  word,
  action,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  /** Required typed confirmation, if any. */
  word?: string;
  action: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const { t } = useSettings();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="dialog-text">{text}</p>
      <form
        className="dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await onConfirm();
            onClose();
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        {word && (
          <label className="field">
            {t("typeToConfirm", { word })}
            <input className="text-field" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" />
          </label>
        )}
        {error && <p className="error-text">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onClose}>
            {t("cancel")}
          </button>
          <button className="primary-button danger" disabled={busy || (!!word && typed !== word)}>
            {action}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

// --- Toasts ---

/** A button in the toast ("Undo"). */
export interface ToastAction {
  label: string;
  run: () => void;
}
type ToastFn = (message: string, kind?: "info" | "error", action?: ToastAction) => void;
const ToastContext = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: "info" | "error"; action?: ToastAction; id: number } | null>(null);
  const show = useCallback<ToastFn>((message, kind = "info", action) => setToast({ message, kind, action, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    // Longer when there's something to read or to undo.
    const timer = window.setTimeout(() => setToast(null), toast.kind === "error" || toast.action ? 6000 : 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className={`toast${toast.kind === "error" ? " error" : ""}`} role="status" key={toast.id}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              className="toast-action"
              onClick={() => {
                toast.action!.run();
                setToast(null);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  );
}

/** A picture when there is one (and it loads), else the name's first letter. */
export function Avatar({ name, src, size }: { name: string; src?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const style = size ? { width: size, height: size, fontSize: size * 0.42 } : undefined;
  if (src && !broken) return <img className="avatar" src={src} alt="" style={style} onError={() => setBroken(true)} />;
  return (
    <span className="avatar" style={style} aria-hidden="true">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

export function CopyButton({ text, className = "icon-button small", label }: { text: string; className?: string; label?: string }) {
  const { t } = useSettings();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      title={done ? t("copied") : t("copy")}
      aria-label={label ?? t("copy")}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      {label && <span>{done ? t("copied") : label}</span>}
    </button>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

/** Asks for one short line of text (a name). */
export function PromptDialog({ title, label, initial = "", action, maxLength = 60, onSubmit, onClose }: { title: string; label: string; initial?: string; action: string; maxLength?: number; onSubmit: (value: string) => void; onClose: () => void }) {
  const { t } = useSettings();
  const [value, setValue] = useState(initial);
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!value.trim()) return;
          onSubmit(value.trim());
          onClose();
        }}
      >
        <label className="field">
          {label}
          <input className="text-field" value={value} onChange={(e) => setValue(e.target.value)} autoFocus maxLength={maxLength} />
        </label>
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onClose}>
            {t("cancel")}
          </button>
          <button className="primary-button" disabled={!value.trim()}>
            {action}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
