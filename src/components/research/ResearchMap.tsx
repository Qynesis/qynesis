"use client";

import { useState, type CSSProperties } from "react";

import { TransitionLink } from "@/components/transitions/PageTransitionContext";
import type { ResearchMapLayout } from "@/lib/cms/research-map";

/**
 * Every post and the topics it is about, joined by lines: pick a topic to filter
 * the list below, or open a post. Sized from its own width like LinkedPictures.
 */
export default function ResearchMap({
  map,
  topic,
  onTopic,
  className = "",
}: {
  map: ResearchMapLayout;
  topic: string | null;
  onTopic: (topic: string) => void;
  className?: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? (topic ? `tag:${topic}` : null);
  const byId = new Map(map.nodes.map((node) => [node.id, node]));
  const unit = (value: number) => `calc(var(--u) * ${value})`;
  const touches = (link: { post: string; tag: string }) => link.post === active || link.tag === active;
  const lit = new Set(active ? [active, ...map.links.filter(touches).flatMap((link) => [link.post, link.tag])] : []);
  const dim = (id: string) => (active && !lit.has(id) ? "opacity-25" : "");

  const hoverProps = (id: string) => ({
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setHovered(id),
    onPointerLeave: () => setHovered(null),
    onFocus: () => setHovered(id),
    onBlur: () => setHovered(null),
  });

  return (
    <div className={`[container-type:inline-size] ${className}`} data-seen>
      <div
        className="relative"
        style={{ "--u": `calc(100cqw / ${map.width})`, aspectRatio: map.width / map.height } as CSSProperties}
      >
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          {map.links.map((link, index) => {
            const from = byId.get(link.post);
            const to = byId.get(link.tag);
            if (!from || !to) return null;
            const d = `M${from.x} ${from.y} L${to.x} ${to.y}`;
            const on = active ? touches(link) : false;
            return (
              <g
                key={`${link.post}-${link.tag}`}
                style={{ "--delay": `${0.5 + (index % 9) * 0.22}s` } as CSSProperties}
                className={`transition-opacity duration-300 ${active && !on ? "opacity-20" : ""}`}
                stroke="#fff"
                fill="none"
              >
                <path d={d} pathLength={100} strokeOpacity={on ? 0.8 : 0.28} strokeWidth="1.2" className="research-line" />
                <path d={d} pathLength={100} strokeWidth="4" strokeLinecap="round" className="research-signal" />
              </g>
            );
          })}
        </svg>

        {map.nodes.map((node) => {
          const style: CSSProperties = {
            left: unit(node.x - node.w / 2),
            top: unit(node.y - node.h / 2),
            width: unit(node.w),
            height: unit(node.h),
          };
          return node.kind === "post" ? (
            <TransitionLink
              key={node.id}
              href={`/research/${node.slug}`}
              {...hoverProps(node.id)}
              className={`absolute grid place-items-center rounded-lg bg-[#EAE9E5] text-center text-black no-underline transition-[opacity,background-color] duration-300 hover:bg-white ${dim(node.id)}`}
              style={{ ...style, padding: `0 ${unit(14)}` }}
            >
              <span className="line-clamp-2 font-medium leading-tight" style={{ fontSize: unit(17) }}>
                {node.label}
              </span>
            </TransitionLink>
          ) : (
            <button
              key={node.id}
              type="button"
              aria-pressed={topic === node.label}
              onClick={() => onTopic(node.label)}
              {...hoverProps(node.id)}
              className={`absolute cursor-pointer truncate rounded-full border transition-[opacity,background-color,color,border-color] duration-300 ${
                topic === node.label
                  ? "border-white bg-white text-black"
                  : "border-white/35 bg-[#070707] text-neutral-200 hover:border-white hover:text-white"
              } ${dim(node.id)}`}
              style={{ ...style, fontSize: unit(15), padding: `0 ${unit(10)}` }}
            >
              {node.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
