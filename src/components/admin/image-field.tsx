"use client";

import { useCallback, useId, useRef, useState } from "react";

import { uploadPicture } from "./upload";
import { buttonGhost, fieldClass } from "./ui";

/**
 * One picture: upload from the computer (resized in the browser) or paste an
 * https:// address. The value is posted with the form under `name`.
 */
export function ImageField({
  name,
  label,
  defaultValue = "",
  hint,
  error,
  aspect = "aspect-[16/10]",
  maxSide,
  onRemove,
  contain = false,
  ratioName,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  /** Also posts the picture's width / height under this name */
  ratioName?: string;
  hint?: string;
  error?: string;
  /** Tailwind aspect class for the preview */
  aspect?: string;
  maxSide?: number;
  /** Shows a "Remove" button that drops the whole field (gallery items) */
  onRemove?: () => void;
  /** Fit the preview instead of cropping it (logos) */
  contain?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [ratio, setRatio] = useState(1.6);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const urlId = useId();

  // Also used as the ref: a cached picture can finish before React attaches onLoad
  const measure = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth && image.naturalHeight) setRatio(image.naturalWidth / image.naturalHeight);
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      setValue(await uploadPicture(file, maxSide));
    } catch (uploadError) {
      setProblem(uploadError instanceof Error ? uploadError.message : "The upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const message = problem ?? error;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input type="hidden" name={name} value={value} />
      {ratioName ? <input type="hidden" name={ratioName} value={ratio} /> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`relative w-full shrink-0 overflow-hidden rounded-xl border border-neutral-950/10 bg-neutral-950/[0.04] sm:w-56 ${aspect}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void onFile(event.dataTransfer.files[0]);
          }}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={measure}
              src={value}
              alt=""
              onLoad={(event) => measure(event.currentTarget)}
              className={`absolute inset-0 h-full w-full ${contain ? "object-contain p-3" : "object-cover"}`}
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center px-3 text-center text-xs text-neutral-950/45">
              No picture yet. Drop one here.
            </span>
          )}
          {busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-semibold">Uploading…</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={buttonGhost}>
              {value ? "Replace picture" : "Upload picture"}
            </button>
            {value ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setValue("")}
                className="h-10 cursor-pointer rounded-lg bg-transparent px-3 text-sm font-semibold text-neutral-950/60 hover:text-neutral-950"
              >
                Clear
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                onClick={onRemove}
                className="h-10 cursor-pointer rounded-lg bg-transparent px-3 text-sm font-semibold text-red-700/80 hover:text-red-700"
              >
                Remove
              </button>
            ) : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <label htmlFor={urlId} className="sr-only">
            Picture address
          </label>
          <input
            id={urlId}
            value={value}
            onChange={(event) => setValue(event.target.value.trim())}
            placeholder="…or paste an https:// address"
            className={`${fieldClass} text-sm`}
          />
          {message ? (
            <p className="text-sm font-semibold text-red-700">{message}</p>
          ) : hint ? (
            <p className="text-sm text-neutral-950/55">{hint}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** A list of pictures posted as repeated `name` values (project galleries). */
export function GalleryField({
  name,
  label,
  defaultValue,
  error,
  max = 12,
}: {
  name: string;
  label: string;
  defaultValue: string[];
  error?: string;
  max?: number;
}) {
  // Stable keys so removing one picture doesn't reset the others
  const [items, setItems] = useState(() => defaultValue.map((src, index) => ({ key: `start-${index}`, src })));
  const counter = useRef(0);

  return (
    <fieldset className="space-y-4">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      {items.map((item, index) => (
        <ImageField
          key={item.key}
          name={name}
          label={`Picture ${index + 1}`}
          defaultValue={item.src}
          onRemove={() => setItems((current) => current.filter((entry) => entry.key !== item.key))}
        />
      ))}
      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
      {items.length < max ? (
        <button
          type="button"
          onClick={() => setItems((current) => [...current, { key: `added-${counter.current++}`, src: "" }])}
          className={buttonGhost}
        >
          Add a gallery picture
        </button>
      ) : null}
    </fieldset>
  );
}
