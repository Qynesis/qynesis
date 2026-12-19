"use client";

import { useActionState, useEffect, useState } from "react";

import { saveStoryAction, type FormState } from "@/app/admin/actions";
import type { CmsStory } from "@/lib/cms/types";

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
  Thumb,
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

function StoryForm({ item, onClose }: { item: CmsStory | null; onClose: () => void }) {
  const [state, formAction] = useActionState(saveStoryAction, initialState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  return (
    <form action={formAction} className={`${card} mb-6 space-y-5 p-5 sm:p-6`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{item ? "Edit client story" : "New client story"}</h2>
        <button type="button" onClick={onClose} className="cursor-pointer bg-transparent text-sm font-semibold text-neutral-950/60 hover:text-neutral-950">
          Cancel
        </button>
      </div>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}

      <ImageField
        name="image"
        label="Artwork picture (optional)"
        defaultValue={item?.image}
        error={state.errors?.image}
        hint="The card takes the picture's shape, so the whole picture shows. Landscape pictures appear largest. Without one the card uses a dark gradient."
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Text at the top of the artwork" hint="Small capitals, e.g. 10K+ SATISFIED CUSTOMERS">
          <input name="badgeText" maxLength={80} defaultValue={item?.badgeText} className={fieldClass} />
        </Field>
        <Field label="Large text on the artwork" hint="e.g. LIVE LIFE IN LUXURY">
          <input name="heroText" maxLength={120} defaultValue={item?.heroText} className={fieldClass} />
        </Field>
      </div>

      <Field label="Project or brand name" error={state.errors?.title}>
        <input name="title" maxLength={80} required defaultValue={item?.title} className={fieldClass} />
      </Field>

      <Field label="Client's quote" error={state.errors?.quote} hint="Shown in full, up to 400 characters. Shorter quotes leave more room for the picture.">
        <textarea name="quote" rows={3} maxLength={400} required defaultValue={item?.quote} className={`${fieldClass} resize-y`} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Client name" error={state.errors?.clientName}>
          <input name="clientName" maxLength={80} required defaultValue={item?.clientName} className={fieldClass} />
        </Field>
        <Field label="Role and company" hint="e.g. Managing Director · Loftloom Living">
          <input name="role" maxLength={120} defaultValue={item?.role} className={fieldClass} />
        </Field>
      </div>

      <Field label="“Explore project” link" error={state.errors?.href} hint="A page on this site like /work, or an https:// address.">
        <input name="href" maxLength={600} defaultValue={item?.href ?? "/work"} className={fieldClass} />
      </Field>

      <Checkbox name="published" label="Show on the website" defaultChecked={item?.published ?? true} />

      <div className="flex items-center gap-4">
        <SubmitButton>{item ? "Save changes" : "Add story"}</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}

export function StoryManager({ items }: { items: CmsStory[] }) {
  const [editing, setEditing] = useState<CmsStory | "new" | null>(null);
  const rows = useRowActions("stories");

  return (
    <>
      <PageHeader
        title="Client stories"
        description="The cards in the “Client Stories & explorations” reel on the home page. The order here is the order on the site."
        action={
          editing ? null : (
            <button type="button" onClick={() => setEditing("new")} className={buttonPrimary}>
              Add story
            </button>
          )
        }
      />

      {editing ? (
        <StoryForm
          key={editing === "new" ? "new" : editing.id}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="No client stories yet">Add your first one. The reel shows only its intro until something is published.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className={`${card} flex gap-4 p-4 sm:p-5 ${item.published ? "" : "opacity-60"}`}>
              <MoveButtons index={index} count={items.length} pending={rows.pending} onMove={(direction) => rows.move(item.id, direction)} />
              <Thumb
                src={item.image}
                className="hidden aspect-[16/10] w-36 bg-gradient-to-br from-neutral-700 to-neutral-950 sm:block"
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-neutral-950/70">&ldquo;{item.quote}&rdquo;</p>
                <p className="mt-1.5 text-xs text-neutral-950/55">
                  {item.clientName}
                  {item.role ? ` · ${item.role}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                  {item.published ? "Live" : "Hidden"}
                  <Toggle
                    checked={item.published}
                    disabled={rows.pending}
                    label={`Show the ${item.title} story on the website`}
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
                    aria-label={`Edit the ${item.title} story`}
                    className={buttonIcon}
                  >
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    disabled={rows.pending}
                    onClick={() => rows.remove(item.id, `the ${item.title} story`)}
                    aria-label={`Delete the ${item.title} story`}
                    className={`${buttonIcon} hover:border-red-600 hover:text-red-700`}
                  >
                    <TrashIcon />
                  </button>
                </div>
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
