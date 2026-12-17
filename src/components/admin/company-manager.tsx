"use client";

import { useActionState, useEffect, useState } from "react";

import { saveCompanyAction, type FormState } from "@/app/admin/actions";
import type { CmsCompany } from "@/lib/cms/types";

import { ImageField } from "./image-field";
import {
  Checkbox,
  EmptyState,
  Field,
  FormNotice,
  MoveButtons,
  PageHeader,
  PencilIcon,
  SubmitButton,
  Toggle,
  TrashIcon,
  buttonGhost,
  buttonIcon,
  buttonPrimary,
  card,
  fieldClass,
  useRowActions,
} from "./ui";

const initialState: FormState = { ok: false };

function CompanyForm({ item, onClose }: { item: CmsCompany | null; onClose: () => void }) {
  const [state, formAction] = useActionState(saveCompanyAction, initialState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  return (
    <form action={formAction} className={`${card} mb-6 space-y-5 p-5 sm:p-6`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{item ? "Edit company" : "New company"}</h2>
        <button type="button" onClick={onClose} className="cursor-pointer bg-transparent text-sm font-semibold text-neutral-950/60 hover:text-neutral-950">
          Cancel
        </button>
      </div>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}

      <Field label="Company name" error={state.errors?.name}>
        <input name="name" maxLength={60} required defaultValue={item?.name} className={fieldClass} />
      </Field>

      <ImageField
        name="logo"
        label="Logo (optional)"
        defaultValue={item?.logo}
        error={state.errors?.logo}
        aspect="aspect-[3/1]"
        maxSide={800}
        contain
        hint="A transparent PNG works best: it is shown as a white silhouette on the dark strip. Without a logo the name is shown in capitals."
      />

      <Checkbox name="published" label="Show on the website" defaultChecked={item?.published ?? true} />

      <div className="flex items-center gap-4">
        <SubmitButton>{item ? "Save changes" : "Add company"}</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}

export function CompanyManager({ items }: { items: CmsCompany[] }) {
  const [editing, setEditing] = useState<CmsCompany | "new" | null>(null);
  const rows = useRowActions("companies");

  return (
    <>
      <PageHeader
        title="Companies"
        description="The “Companies we've worked with” strip on the home page. Only list companies you have actually worked with."
        action={
          editing ? null : (
            <button type="button" onClick={() => setEditing("new")} className={buttonPrimary}>
              Add company
            </button>
          )
        }
      />

      {editing ? (
        <CompanyForm
          key={editing === "new" ? "new" : editing.id}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="No companies yet">The strip is hidden until you add one.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className={`${card} flex items-center gap-4 p-4 sm:p-5 ${item.published ? "" : "opacity-60"}`}>
              <MoveButtons index={index} count={items.length} pending={rows.pending} onMove={(direction) => rows.move(item.id, direction)} />
              <span className="grid h-14 w-32 shrink-0 place-items-center rounded-lg bg-neutral-900 px-3 text-white">
                {item.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.logo} alt="" className="max-h-9 w-auto max-w-full object-contain" />
                ) : (
                  <span className="truncate text-xs font-bold uppercase tracking-[0.2em]">{item.name}</span>
                )}
              </span>
              <p className="min-w-0 flex-1 truncate font-semibold">{item.name}</p>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                {item.published ? "Live" : "Hidden"}
                <Toggle
                  checked={item.published}
                  disabled={rows.pending}
                  label={`Show ${item.name} on the website`}
                  onChange={(next) => rows.setFlag(item.id, "published", next)}
                />
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(item);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label={`Edit ${item.name}`}
                  className={buttonIcon}
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  disabled={rows.pending}
                  onClick={() => rows.remove(item.id, item.name)}
                  aria-label={`Delete ${item.name}`}
                  className={`${buttonIcon} hover:border-red-600 hover:text-red-700`}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing || items.length === 0 ? null : (
        <button type="button" onClick={() => setEditing("new")} className={`${buttonGhost} mt-5`}>
          Add another
        </button>
      )}
    </>
  );
}
