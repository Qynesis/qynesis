"use client";

import { useActionState, useEffect, useState } from "react";

import { saveAiModelAction, type FormState } from "@/app/admin/actions";
import { AI_MODALITIES, AI_MODEL_LIMIT, type CmsAiModel } from "@/lib/cms/types";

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

function AiModelForm({ item, onClose }: { item: CmsAiModel | null; onClose: () => void }) {
  const [state, formAction] = useActionState(saveAiModelAction, initialState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  return (
    <form action={formAction} className={`${card} mb-6 space-y-5 p-5 sm:p-6`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{item ? "Edit AI model card" : "New AI model card"}</h2>
        <button type="button" onClick={onClose} className="cursor-pointer bg-transparent text-sm font-semibold text-neutral-950/60 hover:text-neutral-950">
          Cancel
        </button>
      </div>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}

      <ImageField name="image" label="Card picture" defaultValue={item?.image} error={state.errors?.image} maxSide={1600} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" error={state.errors?.title} hint="e.g. Image to Text">
          <input name="title" maxLength={60} required defaultValue={item?.title} className={fieldClass} />
        </Field>
        <Field label="Task" hint="Small line above the title, e.g. Image-to-Text · OCR">
          <input name="task" maxLength={80} defaultValue={item?.task} className={fieldClass} />
        </Field>
      </div>

      <Field label="Type" error={state.errors?.modality} hint="Shown as the chip in the card's corner.">
        <select name="modality" defaultValue={item?.modality ?? "Vision"} className={fieldClass}>
          {AI_MODALITIES.map((modality) => (
            <option key={modality} value={modality}>
              {modality}
            </option>
          ))}
        </select>
      </Field>

      <Checkbox name="published" label="Show on the website" defaultChecked={item?.published ?? true} />

      <div className="flex items-center gap-4">
        <SubmitButton>{item ? "Save changes" : "Add card"}</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}

export function AiModelManager({ items }: { items: CmsAiModel[] }) {
  const [editing, setEditing] = useState<CmsAiModel | "new" | null>(null);
  const rows = useRowActions("aiModels");
  const live = items.filter((item) => item.published).length;

  return (
    <>
      <PageHeader
        title="AI models"
        description={`The cards that fly in at the end of the AI section on the home page. The grid holds ${AI_MODEL_LIMIT}: the first ${AI_MODEL_LIMIT} live cards are shown.`}
        action={
          editing ? null : (
            <button type="button" onClick={() => setEditing("new")} className={buttonPrimary}>
              Add card
            </button>
          )
        }
      />

      {live > AI_MODEL_LIMIT ? (
        <p className="mb-5 rounded-xl border border-amber-600/30 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {live} cards are live; only the first {AI_MODEL_LIMIT} fit the grid. Hide or reorder the rest.
        </p>
      ) : null}

      {editing ? (
        <AiModelForm
          key={editing === "new" ? "new" : editing.id}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="No AI model cards yet">Add your first one.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className={`${card} flex items-center gap-4 p-4 sm:p-5 ${item.published ? "" : "opacity-60"}`}>
              <MoveButtons index={index} count={items.length} pending={rows.pending} onMove={(direction) => rows.move(item.id, direction)} />
              <Thumb src={item.image} className="hidden aspect-[16/10] w-36 sm:block" />
              <div className="min-w-0 flex-1">
                <span className="rounded-full border border-neutral-950/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-neutral-950/60">
                  {item.modality}
                </span>
                <p className="mt-2 font-semibold">{item.title}</p>
                <p className="text-sm text-neutral-950/55">{item.task}</p>
              </div>
              <div className="flex flex-col items-end justify-between gap-3 self-stretch">
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                  {item.published ? "Live" : "Hidden"}
                  <Toggle
                    checked={item.published}
                    disabled={rows.pending}
                    label={`Show the ${item.title} card on the website`}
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
                    aria-label={`Edit the ${item.title} card`}
                    className={buttonIcon}
                  >
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    disabled={rows.pending}
                    onClick={() => rows.remove(item.id, `the ${item.title} card`)}
                    aria-label={`Delete the ${item.title} card`}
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
