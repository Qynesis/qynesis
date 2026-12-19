"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

import { TransitionLink } from "@/components/transitions/PageTransitionContext";
import type { ResearchMapLayout } from "@/lib/cms/research-map";
import type { PageText, ResearchCard } from "@/lib/cms/types";

import PostArtwork from "./PostArtwork";
import ResearchMap from "./ResearchMap";

type LenisLike = { scrollTo: (target: HTMLElement, options?: { offset?: number }) => void };

const meta = (card: ResearchCard) => [card.dateText, `${card.readMinutes} min read`].filter(Boolean).join(", ");

/** The Research page: heading, the map of posts and topics, then the posts themselves. */
export default function ResearchIndex({
  heading,
  cards,
  maps,
}: {
  heading: PageText;
  cards: ResearchCard[];
  maps: { wide: ResearchMapLayout; narrow: ResearchMapLayout };
}) {
  const [kind, setKind] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const listRef = useRef<HTMLElement>(null);

  const kinds = [...new Set(cards.map((card) => card.kind))];
  const shown = cards.filter((card) => (!kind || card.kind === kind) && (!topic || card.tags.includes(topic)));
  const filtered = Boolean(kind || topic);
  const [lead, ...rest] = shown;

  const pickTopic = (next: string) => {
    if (next === topic) return setTopic(null);
    setTopic(next);
    setKind(null);
    const list = listRef.current;
    if (!list) return;
    const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
    if (lenis) lenis.scrollTo(list);
    else list.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="w-full font-[family-name:var(--font-familjen)]">
      <section data-theme="dark" className="bg-[#070707] px-6 pb-14 pt-28 text-white md:px-12 md:pb-20 md:pt-36">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {heading.eyebrow ? <p className="mb-4 text-sm font-normal text-neutral-400">{heading.eyebrow}</p> : null}
            <h1 className="text-5xl font-light leading-none tracking-tight sm:text-7xl md:text-8xl">{heading.title}</h1>
          </div>
          {heading.intro ? (
            <p className="max-w-[34rem] text-base font-normal leading-relaxed text-neutral-400 sm:text-lg lg:col-span-5">
              {heading.intro}
            </p>
          ) : null}
        </div>

        {cards.length ? (
          <div className="mt-14 md:mt-20">
            <ResearchMap
              map={maps.wide}
              topic={topic}
              onTopic={pickTopic}
              className="mx-auto hidden max-w-[calc(74vh*2.3)] lg:block"
            />
            <ResearchMap map={maps.narrow} topic={topic} onTopic={pickTopic} className="mx-auto max-w-[34rem] lg:hidden" />
          </div>
        ) : null}
      </section>

      <section
        ref={listRef}
        data-theme="light"
        className="min-h-[60vh] bg-[#EAE9E5] px-6 pb-24 pt-14 text-neutral-950 md:px-12 md:pb-36 md:pt-24"
      >
        {cards.length === 0 ? (
          <div className="max-w-xl py-16">
            <h2 className="text-3xl font-normal tracking-tight md:text-5xl">The first article is on its way</h2>
            <p className="mt-5 text-lg font-normal leading-relaxed text-neutral-600">
              Want to know what we are working on in the meantime?{" "}
              <TransitionLink href="/contact" className="text-neutral-950 underline underline-offset-4">
                Ask us
              </TransitionLink>
              .
            </p>
          </div>
        ) : (
          <>
            {kinds.length > 1 || topic ? (
              <div className="mb-12 flex flex-wrap items-center gap-2 md:mb-16">
                {kinds.length > 1
                  ? [null, ...kinds].map((option) => (
                      <button
                        key={option ?? "all"}
                        type="button"
                        aria-pressed={kind === option}
                        onClick={() => setKind(option)}
                        className={`h-10 cursor-pointer rounded-full border px-4 text-sm transition-colors ${
                          kind === option
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-950/25 bg-transparent text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
                        }`}
                      >
                        {option ?? "Everything"}
                      </button>
                    ))
                  : null}
                {topic ? (
                  <button
                    type="button"
                    onClick={() => setTopic(null)}
                    aria-label={`Remove topic ${topic}`}
                    className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-neutral-950 bg-transparent px-4 text-sm text-neutral-950 transition-colors hover:bg-neutral-950 hover:text-white"
                  >
                    {topic}
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}

            <p className="sr-only" aria-live="polite">
              {filtered ? `${shown.length} of ${cards.length} posts shown` : ""}
            </p>

            {lead ? (
              <TransitionLink
                key={lead.id}
                href={`/research/${lead.slug}`}
                className="group grid items-end gap-6 text-inherit no-underline lg:grid-cols-12 lg:gap-10"
              >
                <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-black/10 lg:col-span-7">
                  <PostArtwork id={lead.id} image={lead.image} tagCount={lead.tags.length} />
                </span>
                <span className="block lg:col-span-5">
                  <span className="block text-sm text-neutral-600">
                    {lead.kind}, {meta(lead)}
                  </span>
                  <span className="mt-4 block text-3xl leading-[1.08] tracking-tight text-balance underline-offset-[6px] decoration-1 group-hover:underline md:text-5xl">
                    {lead.title}
                  </span>
                  <span className="mt-4 block max-w-[34rem] text-base leading-relaxed text-neutral-700 md:text-lg">
                    {lead.summary}
                  </span>
                </span>
              </TransitionLink>
            ) : (
              <p className="py-10 text-lg font-normal text-neutral-600">No posts match both filters.</p>
            )}

            {rest.length ? (
              <ul className="mt-20 grid gap-x-6 gap-y-14 sm:grid-cols-2 md:mt-28 lg:grid-cols-3 lg:gap-x-8">
                {rest.map((card) => (
                  <li key={card.id}>
                    <TransitionLink href={`/research/${card.slug}`} className="group block text-inherit no-underline">
                      <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-black/10">
                        <PostArtwork id={card.id} image={card.image} tagCount={card.tags.length} />
                      </span>
                      <span className="mt-5 block text-sm text-neutral-600">
                        {card.kind}, {meta(card)}
                      </span>
                      <span className="mt-2 block text-2xl leading-[1.15] tracking-tight text-balance underline-offset-4 decoration-1 group-hover:underline">
                        {card.title}
                      </span>
                      <span className="mt-3 line-clamp-3 block text-base leading-relaxed text-neutral-700">{card.summary}</span>
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
