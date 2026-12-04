import { useEffect, useId, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { AlertCircle, Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function Action({
  tone = "primary",
  busy = false,
  children,
  className = "",
  ...props
}: ComponentProps<"button"> & {
  tone?: "primary" | "secondary" | "quiet" | "danger";
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`ui-action ui-${tone} ${className}`}
      disabled={busy || props.disabled}
      aria-busy={busy || undefined}
    >
      {busy && (
        <LoaderCircle size={16} className="ui-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function FieldControl({
  label,
  id,
  error,
  hint,
  children,
}: {
  label: string;
  id: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p id={`${id}-help`} className="ui-field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-help`} className="ui-help">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function Select(props: ComponentProps<"select">) {
  return (
    <span className="ui-select">
      <select {...props} />
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  );
}

export function Panel({ className = "", ...props }: ComponentProps<"section">) {
  return <section {...props} className={`ui-panel ${className}`} />;
}

export function PageHeading({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="ui-page-heading">
      <div>
        {eyebrow && <p className="ui-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ui-empty">
      <span className="ui-icon">
        <Icon size={21} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function Notice({
  children,
  success = false,
}: {
  children: ReactNode;
  success?: boolean;
}) {
  const Icon = success ? Check : AlertCircle;
  return (
    <div
      className={`ui-notice${success ? " ui-notice-success" : ""}`}
      role={success ? "status" : "alert"}
    >
      <Icon size={17} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="ui-skeletons" role="status" aria-label="Loading records">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="ui-skeleton" aria-hidden="true" />
      ))}
    </div>
  );
}

export function Status({ children }: { children: ReactNode }) {
  return <span className="ui-status">{children}</span>;
}

export function Avatar({
  name,
  square = false,
}: {
  name: string;
  square?: boolean;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "F";
  return (
    <span
      className={`ui-avatar${square ? " ui-avatar-square" : ""}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Dialog({
  title,
  description,
  children,
  onClose,
  busy = false,
  drawer = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  drawer?: boolean;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const reduced = useReducedMotion();
  const [closing, setClosing] = useState(false);
  function close() {
    if (busy || closing) return;
    if (reduced) onClose();
    else setClosing(true);
  }
  useEffect(() => {
    const dialog = element.current;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={element}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={`ui-dialog${drawer ? " ui-drawer" : ""}`}
      data-closing={closing || undefined}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <motion.div
        className="ui-dialog-content"
        initial={
          reduced
            ? false
            : { opacity: 0, x: drawer ? -12 : 0, y: drawer ? 0 : 8 }
        }
        animate={
          closing
            ? { opacity: 0, x: drawer ? -8 : 0, y: drawer ? 0 : 4 }
            : { opacity: 1, x: 0, y: 0 }
        }
        onAnimationComplete={() => {
          if (closing) onClose();
        }}
        transition={{ duration: reduced ? 0 : 0.16 }}
      >
        <header className="ui-dialog-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p id={descriptionId}>{description}</p>}
          </div>
          <Action
            tone="quiet"
            className="ui-icon-action"
            onClick={close}
            disabled={busy || closing}
            aria-label="Close dialog"
          >
            <X size={19} />
          </Action>
        </header>
        {children}
      </motion.div>
    </dialog>
  );
}

export function Toast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, 4800);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          className="ui-toast"
          key={message}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
        >
          <span role="status">
            <Check size={17} />
            {message}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
          >
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1 && page <= 1) return null;
  return (
    <nav className="ui-pagination" aria-label="Pagination">
      <Action
        tone="secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </Action>
      <span>
        Page {page} of {Math.max(1, pages)}
      </span>
      <Action
        tone="secondary"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Action>
    </nav>
  );
}
