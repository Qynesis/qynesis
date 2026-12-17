/**
 * Admin class names. Kept out of the "use client" ui module so server pages
 * can use them too (a client module only hands the server references).
 */

export const fieldClass =
  "w-full rounded-lg border border-neutral-950/15 bg-white px-3 py-2.5 text-[0.95rem] leading-snug text-neutral-950 placeholder:text-neutral-950/35 outline-none transition focus:border-neutral-950 focus:ring-3 focus:ring-neutral-950/10";

export const buttonPrimary =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50";

export const buttonGhost =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-950/15 bg-white px-4 text-sm font-semibold text-neutral-950 transition hover:border-neutral-950/40 disabled:cursor-not-allowed disabled:opacity-50";

export const buttonIcon =
  "grid size-9 cursor-pointer place-items-center rounded-lg border border-neutral-950/15 bg-white text-neutral-950 transition hover:border-neutral-950/40 disabled:cursor-not-allowed disabled:opacity-40";

export const card = "rounded-2xl border border-neutral-950/10 bg-white";
