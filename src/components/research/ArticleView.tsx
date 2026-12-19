import type { CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { TransitionLink } from "@/components/transitions/PageTransitionContext";
import type { CmsResearch, ResearchCard } from "@/lib/cms/types";

import ArticleBlocks, { headingId } from "./ArticleBlocks";
import PostArtwork from "./PostArtwork";
import ReadingRuler from "./ReadingRuler";
import ZoomPicture from "./ZoomPicture";

const END_ID = "article-end";

/** A research article, used by the public page and by the admin preview. */
export default function ArticleView({
  post,
  card,
  related,
}: {
  post: CmsResearch;
  card: ResearchCard;
  related: { card: ResearchCard; shared: string[] }[];
}) {
  const headings = post.blocks.flatMap((block) =>
    block.type === "heading" ? [{ id: headingId(block.id), text: block.text }] : [],
  );
  const externalLink = /^https?:/.test(post.linkUrl);
  const facts = [
    { label: "Type", value: post.kind },
    { label: "By", value: post.author },
    { label: "Published", value: card.dateText },
    { label: "Reading time", value: `${card.readMinutes} min` },
    { label: "Topics", value: post.tags.join(", ") },
  ].filter((fact) => fact.value);

  return (
    <article className="w-full font-[family-name:var(--font-familjen)]">
      <header data-theme="dark" className="bg-[#070707] px-6 pb-14 pt-28 text-white md:px-12 md:pb-20 md:pt-36">
        <TransitionLink
          href="/research"
          className="group inline-flex items-center gap-2 text-sm text-neutral-400 no-underline transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          All research
        </TransitionLink>

        <h1 className="mt-10 max-w-[18ch] text-4xl font-normal leading-[1.03] tracking-tight text-balance sm:text-6xl md:mt-14 lg:max-w-[20ch] lg:text-7xl xl:text-8xl">
          {post.title}
        </h1>

        <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {post.summary ? (
              <p className="max-w-[40rem] text-lg font-normal leading-relaxed text-neutral-300 md:text-xl md:leading-relaxed">
                {post.summary}
              </p>
            ) : null}
            {post.linkUrl ? (
              <a
                href={post.linkUrl}
                target={externalLink ? "_blank" : undefined}
                rel={externalLink ? "noreferrer" : undefined}
                className="group mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black no-underline transition-colors hover:bg-neutral-200"
              >
                {post.linkLabel || "Open the source"}
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            ) : null}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm leading-relaxed lg:col-span-4 lg:col-start-9">
            {facts.map((fact) => (
              <div key={fact.label} className="contents">
                <dt className="text-neutral-500">{fact.label}</dt>
                <dd className="text-neutral-200">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div
        data-theme="light"
        className="overflow-x-clip bg-[#EAE9E5] px-6 pb-24 text-neutral-950 md:px-12 md:pb-36"
      >
        {post.image ? (
          // The cover sits across the dark header and the light page below it
          <div
            className="relative mx-auto max-w-[min(100%,calc(86vh*var(--cover)))]"
            style={{ "--cover": post.imageRatio } as CSSProperties}
          >
            <div aria-hidden="true" className="absolute -inset-x-[100vw] top-0 h-1/2 bg-[#070707]" />
            <div className="relative">
              <ZoomPicture src={post.image} alt="" ratio={post.imageRatio} className="rounded-xl" />
            </div>
          </div>
        ) : null}

        <div className="grid gap-12 pt-14 md:pt-24 lg:grid-cols-12 lg:gap-8">
          <aside className="hidden lg:col-span-3 lg:block">
            {headings.length > 1 ? (
              <div className="sticky top-32 max-h-[calc(100vh-10rem)] overflow-y-auto pr-4">
                <ReadingRuler headings={headings} endId={END_ID} />
              </div>
            ) : null}
          </aside>
          <div className="min-w-0 lg:col-span-9">
            <ArticleBlocks blocks={post.blocks} />
            <div id={END_ID} />
          </div>
        </div>

        {related.length ? (
          <section className="mt-24 border-t border-neutral-950/20 pt-10 md:mt-36">
            <h2 className="text-3xl font-normal tracking-tight md:text-4xl">Connected research</h2>
            <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map(({ card: entry, shared }) => (
                <li key={entry.id}>
                  <TransitionLink href={`/research/${entry.slug}`} className="group block text-inherit no-underline">
                    <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-black/10">
                      <PostArtwork id={entry.id} image={entry.image} tagCount={entry.tags.length} />
                    </span>
                    <span className="mt-4 block text-xl leading-snug tracking-tight underline-offset-4 group-hover:underline">
                      {entry.title}
                    </span>
                    <span className="mt-2 block text-sm text-neutral-600">
                      {shared.length ? `Also about ${shared.join(", ")}` : `${entry.kind}, ${entry.dateText}`}
                    </span>
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
