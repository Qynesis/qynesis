"use client";

import { useRef, useState } from "react";

import { buttonGhost } from "./ui";
import { pictureRatio, uploadPicture } from "./upload";

export interface PickedPicture {
  src: string;
  ratio: number;
}

/** A button that uploads one or several pictures and hands back their address and shape. */
export function PicturePicker({
  label,
  multiple = false,
  onPicked,
}: {
  label: string;
  multiple?: boolean;
  onPicked: (pictures: PickedPicture[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Uploads take a while; hand the result to the newest version of the form
  const onPickedRef = useRef(onPicked);
  const keepLatest = () => {
    onPickedRef.current = onPicked;
  };

  const onFiles = async (files: File[]) => {
    if (!files.length) return;
    setProblem(null);
    const done: PickedPicture[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(files.length > 1 ? `Uploading ${index + 1} of ${files.length}…` : "Uploading…");
        const src = await uploadPicture(file);
        done.push({ src, ratio: await pictureRatio(src) });
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "The upload failed.");
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
    if (done.length) onPickedRef.current(done);
  };

  return (
    <div ref={keepLatest}>
      <button type="button" disabled={Boolean(progress)} onClick={() => fileRef.current?.click()} className={buttonGhost}>
        {progress ?? label}
      </button>
      <input
        ref={fileRef}
        type="file"
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(event) => void onFiles([...(event.target.files ?? [])])}
      />
      {problem ? <p className="mt-1.5 text-sm font-semibold text-red-700">{problem}</p> : null}
    </div>
  );
}
