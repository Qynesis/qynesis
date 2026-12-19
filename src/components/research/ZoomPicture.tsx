"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

/** A picture at its own proportions; clicking it opens it as large as the screen allows. */
export default function ZoomPicture({
  src,
  alt,
  ratio,
  className = "",
}: {
  src: string;
  alt: string;
  ratio: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={alt ? `Enlarge picture: ${alt}` : "Enlarge picture"}
        style={{ aspectRatio: ratio }}
        className={`block w-full cursor-zoom-in overflow-hidden bg-black/5 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
      </button>

      {open ? (
        <dialog
          ref={dialogRef}
          onClose={() => setOpen(false)}
          onClick={() => dialogRef.current?.close()}
          data-lenis-prevent
          aria-label={alt || "Picture"}
          className="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out bg-[#070707]/95 p-4 backdrop:bg-black/60 md:p-10"
        >
          <div className="flex h-full flex-col items-center justify-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} className="min-h-0 max-w-full flex-initial rounded-md object-contain" />
            {alt ? <p className="shrink-0 text-center text-sm font-normal text-white/75">{alt}</p> : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            className="absolute right-4 top-4 grid size-11 cursor-pointer place-items-center rounded-full border border-white/30 bg-transparent text-white transition-colors hover:bg-white hover:text-black md:right-8 md:top-8"
          >
            <X className="size-5" />
          </button>
        </dialog>
      ) : null}
    </>
  );
}
