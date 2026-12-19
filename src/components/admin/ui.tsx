"use client";

import { useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

import {
  deleteItemAction,
  moveItemAction,
  setFlagAction,
  type FormState,
} from "@/app/admin/actions";
import type { CollectionKey } from "@/lib/cms/types";

import { buttonIcon, buttonPrimary, card } from "./styles";

export { buttonGhost, buttonIcon, buttonPrimary, card, fieldClass } from "./styles";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-neutral-950/60">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-sm font-semibold text-red-700">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-sm text-neutral-950/55">{hint}</span>
      ) : null}
    </label>
  );
}

/** Submit button that disables itself while its form's action runs (`saving`: for forms using useSaveForm). */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  saving = false,
}: {
  children: ReactNode;
  pendingLabel?: string;
  saving?: boolean;
}) {
  const status = useFormStatus();
  const pending = status.pending || saving;
  return (
    <button type="submit" disabled={pending} className={buttonPrimary}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Success / error line under a form. */
export function FormNotice({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role="status" className={`text-sm font-semibold ${state.ok ? "text-emerald-700" : "text-red-700"}`}>
      {state.message}
    </p>
  );
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-50 ${
        checked ? "bg-neutral-950" : "bg-neutral-950/20"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

export function Checkbox({ name, label, defaultChecked }: { name: string; label: ReactNode; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-semibold">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-neutral-950" />
      {label}
    </label>
  );
}

export function ChevronIcon({ direction }: { direction: "up" | "down" }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={direction === "up" ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
    </svg>
  );
}

/** Small picture preview for list rows. */
export function Thumb({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  return (
    <span className={`shrink-0 overflow-hidden rounded-lg bg-neutral-950/[0.06] ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" decoding="async" />
      ) : null}
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={`${card} px-6 py-16 text-center`}>
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-neutral-950/60">{children}</p>
    </div>
  );
}

/**
 * Order, visibility and delete controls for one row of a list. Runs the
 * shared list actions and reports failures (e.g. no database connected).
 */
export function useRowActions(collection: CollectionKey) {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<FormState>) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok && result.message) window.alert(result.message);
    });
  return {
    pending,
    move: (id: string, direction: "up" | "down") => run(() => moveItemAction(collection, id, direction)),
    remove: (id: string, what: string) => {
      if (window.confirm(`Delete ${what}? This can't be undone.`)) run(() => deleteItemAction(collection, id));
    },
    setFlag: (id: string, flag: "published" | "showOnHome", value: boolean) =>
      run(() => setFlagAction(collection, id, flag, value)),
  };
}

export function MoveButtons({
  index,
  count,
  pending,
  onMove,
}: {
  index: number;
  count: number;
  pending: boolean;
  onMove: (direction: "up" | "down") => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={pending || index === 0}
        onClick={() => onMove("up")}
        aria-label="Move up"
        className={buttonIcon}
      >
        <ChevronIcon direction="up" />
      </button>
      <button
        type="button"
        disabled={pending || index === count - 1}
        onClick={() => onMove("down")}
        aria-label="Move down"
        className={buttonIcon}
      >
        <ChevronIcon direction="down" />
      </button>
    </div>
  );
}
