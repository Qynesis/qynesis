"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { saveResearchAction } from "@/app/admin/actions";
import type { CmsResearch } from "@/lib/cms/types";

import { BlockEditor } from "./block-editor";
import { ImageField } from "./image-field";
import { Checkbox, Field, FormNotice, PageHeader, SubmitButton, buttonGhost, card, fieldClass } from "./ui";
import { useSaveForm } from "./use-save-form";

export function ResearchEditor({ post, today, kinds }: { post: CmsResearch | null; today: string; kinds: string[] }) {
  const { state, pending, onSubmit } = useSaveForm(saveResearchAction);
  const errors = state.errors ?? {};
  const [blocks, setBlocks] = useState(post?.blocks ?? []);

  // Counts edits, and remembers how many were in the last save
  const [edits, setEdits] = useState(0);
  const [sent, setSent] = useState(0);
  const unsaved = edits > (state.ok || pending ? sent : 0);
  const edited = () => setEdits((count) => count + 1);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    setSent(edits);
    onSubmit(event);
  };

  return (
    <form onSubmit={submit} onChange={edited} className="space-y-6">
      <PageHeader
        title={post ? post.title : "New article"}
        action={
          <Link
            href="/admin/research"
            onClick={(event) => {
              if (unsaved && !window.confirm("Leave without saving your changes?")) event.preventDefault();
            }}
            className={buttonGhost}
          >
            Back to research
          </Link>
        }
      />
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />

      <section className={`${card} space-y-5 p-5 sm:p-6`}>
        <h2 className="text-lg font-semibold">About the article</h2>
        <Field label="Title" error={errors.title}>
          <input name="title" maxLength={160} required defaultValue={post?.title} className={fieldClass} />
        </Field>
        <Field label="Summary" hint="One or two sentences, shown under the title and in the list.">
          <textarea name="summary" rows={2} maxLength={320} defaultValue={post?.summary} className={`${fieldClass} resize-y`} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Type" hint="Choose one or type your own.">
            <input name="kind" list="research-kinds" maxLength={30} defaultValue={post?.kind ?? "Article"} className={fieldClass} />
            <datalist id="research-kinds">
              {kinds.map((kind) => (
                <option key={kind} value={kind} />
              ))}
            </datalist>
          </Field>
          <Field label="Date" error={errors.date}>
            <input type="date" name="date" required defaultValue={post?.date ?? today} className={fieldClass} />
          </Field>
          <Field label="Author">
            <input name="author" maxLength={80} defaultValue={post?.author} className={fieldClass} />
          </Field>
        </div>
        <Field
          label="Topics"
          hint="Separate with commas, up to 8. Articles that share a topic are connected on the Research page, so write it the same way each time."
        >
          <input
            name="tags"
            maxLength={400}
            defaultValue={post?.tags.join(", ")}
            placeholder="Computer vision, OCR"
            className={fieldClass}
          />
        </Field>
        <ImageField
          name="image"
          ratioName="imageRatio"
          label="Cover picture (optional)"
          defaultValue={post?.image}
          error={errors.image}
          contain
          hint="Shown whole at the top of the article. Without one, the list shows a drawing made from its topics."
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Link to a paper or project (optional)" error={errors.linkUrl}>
            <input name="linkUrl" maxLength={600} defaultValue={post?.linkUrl} placeholder="https://" className={fieldClass} />
          </Field>
          <Field label="Text of that button">
            <input name="linkLabel" maxLength={40} defaultValue={post?.linkLabel} placeholder="Read the paper" className={fieldClass} />
          </Field>
        </div>
        <Field
          label="Page address"
          error={errors.slug}
          hint="The part after qynesis.com/research/. Leave empty to make it from the title."
        >
          <input name="slug" maxLength={120} defaultValue={post?.slug} placeholder="made-from-the-title" className={fieldClass} />
        </Field>
        <Checkbox name="published" label="Show on the website" defaultChecked={post?.published ?? false} />
      </section>

      <div>
        <h2 className="mb-4 text-lg font-semibold">The article</h2>
        <BlockEditor
          blocks={blocks}
          onChange={(change) => {
            setBlocks(change);
            edited();
          }}
        />
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-neutral-950/10 bg-[#f4f4f2]/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <SubmitButton saving={pending}>{post ? "Save changes" : "Save article"}</SubmitButton>
        {post ? (
          <a href={`/admin/preview/research/${post.id}`} target="_blank" rel="noreferrer" className={buttonGhost}>
            Preview
          </a>
        ) : null}
        {unsaved && !state.errors ? (
          <p className="text-sm text-neutral-950/55">{post ? "Unsaved changes; the preview shows the last save." : "Not saved yet."}</p>
        ) : (
          <FormNotice state={state} />
        )}
      </div>
    </form>
  );
}
