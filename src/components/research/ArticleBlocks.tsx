import type { ResearchBlock } from "@/lib/cms/types";

import LinkedPictures from "./LinkedPictures";
import RichText from "./RichText";
import ZoomPicture from "./ZoomPicture";

export const headingId = (blockId: string) => `part-${blockId}`;

const COLUMNS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" } as const;

function Block({ block }: { block: ResearchBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h2
          id={headingId(block.id)}
          className="max-w-[46rem] pt-6 first:pt-0 text-3xl font-normal leading-[1.1] tracking-tight text-balance text-neutral-950 md:pt-10 md:first:pt-0 md:text-4xl"
        >
          {block.text}
        </h2>
      );
    case "text":
      return (
        <div className="max-w-[42rem]">
          <RichText text={block.text} />
        </div>
      );
    case "images":
      return (
        <div className={`grid items-start gap-5 py-4 md:gap-6 ${COLUMNS[block.columns]}`}>
          {block.images.map((image, index) => (
            <figure key={index}>
              <ZoomPicture src={image.src} alt={image.caption} ratio={image.ratio} className="rounded-xl" />
              {image.caption ? (
                <figcaption className="mt-3 text-sm leading-relaxed text-neutral-600">{image.caption}</figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      );
    case "diagram":
      return (
        <div className="py-6">
          <LinkedPictures nodes={block.nodes} edges={block.edges} caption={block.caption} />
        </div>
      );
    case "quote":
      return (
        <blockquote className="max-w-[50rem] py-6 md:py-10">
          <p className="text-2xl font-normal leading-[1.25] tracking-tight text-balance text-neutral-950 md:text-4xl md:leading-[1.2]">
            {block.text}
          </p>
          {block.by ? <footer className="mt-4 text-sm text-neutral-600">{block.by}</footer> : null}
        </blockquote>
      );
    case "stats":
      return (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 py-6 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {block.items.map((item, index) => (
            <div key={index} className="flex flex-col-reverse justify-end border-t border-neutral-950/25 pt-4">
              <dt className="mt-2 text-sm leading-snug text-neutral-600">{item.label}</dt>
              <dd className="text-4xl font-normal tracking-tight tabular-nums text-neutral-950 md:text-5xl">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      );
  }
}

export default function ArticleBlocks({ blocks }: { blocks: ResearchBlock[] }) {
  return (
    <div className="space-y-7 md:space-y-8">
      {blocks.map((block) => (
        <Block key={block.id} block={block} />
      ))}
    </div>
  );
}
