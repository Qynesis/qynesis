"use client";

import { useRef } from "react";

import type { ResearchBlock, ResearchBlockType } from "@/lib/cms/types";

import { DiagramEditor } from "./diagram-editor";
import { PicturePicker } from "./picture-picker";
import { ChevronIcon, Field, TrashIcon, buttonGhost, buttonIcon, card, fieldClass } from "./ui";

const newId = () => crypto.randomUUID().slice(0, 8);

const BLOCKS: { type: ResearchBlockType; name: string; create: () => ResearchBlock }[] = [
  { type: "heading", name: "Heading", create: () => ({ id: newId(), type: "heading", text: "" }) },
  { type: "text", name: "Text", create: () => ({ id: newId(), type: "text", text: "" }) },
  { type: "images", name: "Pictures", create: () => ({ id: newId(), type: "images", images: [], columns: 1 }) },
  {
    type: "diagram",
    name: "Linked pictures",
    create: () => ({ id: newId(), type: "diagram", nodes: [], edges: [], caption: "" }),
  },
  { type: "quote", name: "Quote", create: () => ({ id: newId(), type: "quote", text: "", by: "" }) },
  {
    type: "stats",
    name: "Key figures",
    create: () => ({ id: newId(), type: "stats", items: [{ value: "", label: "" }] }),
  },
];
const nameOf = (type: ResearchBlockType) => BLOCKS.find((entry) => entry.type === type)!.name;

type Update = (change: (block: ResearchBlock) => ResearchBlock) => void;

/** The article body: a list of blocks that can be added, edited, reordered and removed. */
export function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: ResearchBlock[];
  onChange: (change: (current: ResearchBlock[]) => ResearchBlock[]) => void;
}) {
  const move = (index: number, by: -1 | 1) =>
    onChange((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  return (
    <div
      className="space-y-4"
      onKeyDown={(event) => {
        // Enter in a one-line field would otherwise submit (save) the whole article
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
    >
      {blocks.map((block, index) => (
        <section key={block.id} className={`${card} p-4 sm:p-5`} aria-label={`${nameOf(block.type)}, part ${index + 1}`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-neutral-950/55">{nameOf(block.type)}</h3>
            <div className="flex gap-1.5">
              <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)} className={buttonIcon}>
                <ChevronIcon direction="up" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={index === blocks.length - 1}
                onClick={() => move(index, 1)}
                className={buttonIcon}
              >
                <ChevronIcon direction="down" />
              </button>
              <button
                type="button"
                aria-label={`Remove this ${nameOf(block.type).toLowerCase()} block`}
                onClick={() => {
                  if (window.confirm("Remove this part of the article?")) {
                    onChange((current) => current.filter((entry) => entry.id !== block.id));
                  }
                }}
                className={`${buttonIcon} hover:border-red-600 hover:text-red-700`}
              >
                <TrashIcon />
              </button>
            </div>
          </div>
          <BlockFields
            block={block}
            update={(change) => onChange((current) => current.map((entry) => (entry.id === block.id ? change(entry) : entry)))}
          />
        </section>
      ))}

      <div className="rounded-2xl border border-dashed border-neutral-950/25 p-4 sm:p-5">
        <p className="mb-3 text-sm font-semibold">{blocks.length ? "Add the next part" : "Start the article with"}</p>
        <div className="flex flex-wrap gap-2">
          {BLOCKS.map((entry) => (
            <button
              key={entry.type}
              type="button"
              onClick={() => onChange((current) => [...current, entry.create()])}
              className={buttonGhost}
            >
              {entry.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BlockFields({ block, update }: { block: ResearchBlock; update: Update }) {
  /** Changes fields of the block; every block only ever receives its own fields */
  const patch = (fields: object) => update((current) => ({ ...current, ...fields }) as ResearchBlock);

  switch (block.type) {
    case "heading":
      return (
        <input
          value={block.text}
          maxLength={160}
          aria-label="Heading"
          placeholder="Heading, also listed in the contents beside the article"
          onChange={(event) => patch({ text: event.target.value })}
          className={`${fieldClass} text-lg font-semibold`}
        />
      );

    case "text":
      return <TextField value={block.text} onChange={(value) => patch({ text: value })} />;

    case "images":
      return (
        <div className="space-y-4">
          {block.images.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {block.images.map((image, index) => (
                <li key={`${image.src}-${index}`} className="space-y-2">
                  <div className="relative overflow-hidden rounded-lg bg-neutral-950/[0.06]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.src} alt="" className="mx-auto max-h-60 max-w-full object-contain" />
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={image.caption}
                      maxLength={240}
                      aria-label={`Caption of picture ${index + 1}`}
                      placeholder="Caption (optional)"
                      onChange={(event) =>
                        patch({
                          images: block.images.map((entry, i) =>
                            i === index ? { ...entry, caption: event.target.value } : entry,
                          ),
                        })
                      }
                      className={`${fieldClass} text-sm`}
                    />
                    <button
                      type="button"
                      aria-label={`Move picture ${index + 1} forward`}
                      disabled={index === 0}
                      onClick={() => {
                        const images = [...block.images];
                        [images[index - 1], images[index]] = [images[index], images[index - 1]];
                        patch({ images });
                      }}
                      className={`${buttonIcon} size-10 shrink-0`}
                    >
                      <ChevronIcon direction="up" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove picture ${index + 1}`}
                      onClick={() => patch({ images: block.images.filter((_, i) => i !== index) })}
                      className={`${buttonIcon} size-10 shrink-0 hover:border-red-600 hover:text-red-700`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <PicturePicker
              label="Add pictures"
              multiple
              onPicked={(pictures) =>
                update((current) =>
                  current.type === "images"
                    ? {
                        ...current,
                        images: [...current.images, ...pictures.map((picture) => ({ ...picture, caption: "" }))].slice(0, 12),
                        // Several pictures usually belong side by side
                        columns: current.images.length === 0 && pictures.length > 1 ? 2 : current.columns,
                      }
                    : current,
                )
              }
            />
            <label className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold">
              Per row
              <select
                value={block.columns}
                onChange={(event) => patch({ columns: Number(event.target.value) })}
                className={`${fieldClass} w-auto`}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </label>
          </div>
        </div>
      );

    case "diagram":
      return (
        <div className="space-y-4">
          <DiagramEditor nodes={block.nodes} edges={block.edges} onChange={patch} />
          <Field label="Caption (optional)">
            <input
              value={block.caption}
              maxLength={240}
              onChange={(event) => patch({ caption: event.target.value })}
              className={fieldClass}
            />
          </Field>
        </div>
      );

    case "quote":
      return (
        <div className="space-y-4">
          <textarea
            value={block.text}
            rows={2}
            maxLength={600}
            aria-label="Quote"
            placeholder="The sentence people should remember"
            onChange={(event) => patch({ text: event.target.value })}
            className={`${fieldClass} resize-y`}
          />
          <input
            value={block.by}
            maxLength={120}
            aria-label="Who said it"
            placeholder="Who said it (optional)"
            onChange={(event) => patch({ by: event.target.value })}
            className={fieldClass}
          />
        </div>
      );

    case "stats":
      return (
        <div className="space-y-3">
          {block.items.map((item, index) => {
            const patchItem = (fields: Partial<typeof item>) =>
              patch({ items: block.items.map((entry, i) => (i === index ? { ...entry, ...fields } : entry)) });
            return (
              <div key={index} className="flex gap-2">
                <input
                  value={item.value}
                  maxLength={20}
                  aria-label={`Figure ${index + 1}`}
                  placeholder="63%"
                  onChange={(event) => patchItem({ value: event.target.value })}
                  className={`${fieldClass} w-28 shrink-0 sm:w-36`}
                />
                <input
                  value={item.label}
                  maxLength={80}
                  aria-label={`What figure ${index + 1} means`}
                  placeholder="What it means"
                  onChange={(event) => patchItem({ label: event.target.value })}
                  className={fieldClass}
                />
                <button
                  type="button"
                  aria-label={`Remove figure ${index + 1}`}
                  onClick={() => patch({ items: block.items.filter((_, i) => i !== index) })}
                  className={`${buttonIcon} size-11 shrink-0 hover:border-red-600 hover:text-red-700`}
                >
                  <TrashIcon />
                </button>
              </div>
            );
          })}
          {block.items.length < 8 ? (
            <button
              type="button"
              onClick={() => patch({ items: [...block.items, { value: "", label: "" }] })}
              className={buttonGhost}
            >
              Add a figure
            </button>
          ) : null}
        </div>
      );
  }
}

function TextField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const areaRef = useRef<HTMLTextAreaElement>(null);

  /** Puts marks around the selected text (or around a placeholder) and keeps it selected */
  const wrap = (before: string, after: string, placeholder: string) => {
    const area = areaRef.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end } = area;
    const chosen = value.slice(start, end) || placeholder;
    onChange(value.slice(0, start) + before + chosen + after + value.slice(end));
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + before.length, start + before.length + chosen.length);
    });
  };
  const bulletList = () => {
    const area = areaRef.current;
    if (!area) return;
    const start = value.lastIndexOf("\n", area.selectionStart - 1) + 1;
    const end = area.selectionEnd;
    const bullets = (value.slice(start, end) || "First point")
      .split("\n")
      .map((line) => (line.trim() && !line.startsWith("- ") ? `- ${line}` : line))
      .join("\n");
    onChange(value.slice(0, start) + bullets + value.slice(end));
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + bullets.length, start + bullets.length);
    });
  };

  const tool = "h-8 cursor-pointer rounded-md bg-transparent px-2.5 text-sm hover:bg-neutral-950/[0.07]";
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1">
        <button type="button" onClick={() => wrap("**", "**", "bold text")} className={`${tool} font-bold`}>
          Bold
        </button>
        <button type="button" onClick={() => wrap("*", "*", "italic text")} className={`${tool} italic`}>
          Italic
        </button>
        <button type="button" onClick={() => wrap("[", "](https://)", "link text")} className={`${tool} underline`}>
          Link
        </button>
        <button type="button" onClick={bulletList} className={tool}>
          List
        </button>
      </div>
      <textarea
        ref={areaRef}
        value={value}
        rows={Math.min(22, Math.max(5, value.split("\n").length + Math.floor(value.length / 95)))}
        maxLength={20000}
        aria-label="Text"
        placeholder="Write here. Leave an empty line between paragraphs."
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClass} resize-y leading-relaxed`}
      />
    </div>
  );
}
