"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

import { diagramBounds, edgePath, nodeBox } from "@/lib/cms/diagram";
import type { DiagramEdge, DiagramNode } from "@/lib/cms/types";

import ZoomPicture from "./ZoomPicture";

/**
 * Pictures joined by lines, as arranged in the admin panel. Everything is sized
 * from the canvas width (--u is one canvas unit), so the drawing keeps its
 * proportions at any size; on phones it scrolls sideways instead of shrinking
 * until it can't be read.
 */
export default function LinkedPictures({
  nodes,
  edges,
  caption,
}: {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  caption: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const markerId = useId();
  const [seen, setSeen] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const bounds = diagramBounds(nodes);
  const boxes = new Map(nodes.map((node) => [node.id, nodeBox(node)]));
  const unit = (value: number) => `calc(var(--u) * ${Math.round(value * 10) / 10})`;
  const touches = (edge: DiagramEdge) => edge.from === active || edge.to === active;
  const related = new Set(active ? edges.filter(touches).flatMap((edge) => [edge.from, edge.to]) : []);

  return (
    <figure ref={rootRef} data-seen={seen || undefined}>
      <div className="-mx-6 overflow-x-auto px-6 md:mx-0 md:px-0">
        <div
          className="[container-type:inline-size]"
          style={{ minWidth: Math.min(bounds.w, 600), maxWidth: bounds.w * 1.25 }}
        >
          <div
            className="relative"
            style={{ "--u": `calc(100cqw / ${bounds.w})`, aspectRatio: bounds.w / bounds.h } as CSSProperties}
          >
            <svg
              viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id={markerId}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="11"
                  markerHeight="11"
                  markerUnits="userSpaceOnUse"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0.8 10 5 0 9.2Z" fill="#141414" />
                </marker>
              </defs>
              {edges.map((edge, index) => {
                const from = boxes.get(edge.from);
                const to = boxes.get(edge.to);
                if (!from || !to) return null;
                const { d } = edgePath(from, to);
                return (
                  <g
                    key={edge.id}
                    style={{ "--delay": `${0.15 + index * 0.14}s` } as CSSProperties}
                    className={`transition-opacity duration-300 ${active && !touches(edge) ? "opacity-15" : ""}`}
                    fill="none"
                  >
                    <path d={d} pathLength={100} stroke="#141414" strokeWidth="1.6" className="research-line" />
                    {/* Only carries the arrow heads, which appear once the line has arrived */}
                    <path
                      d={d}
                      stroke="transparent"
                      strokeWidth="1.6"
                      className="research-arrow"
                      markerEnd={edge.arrow === "none" ? undefined : `url(#${markerId})`}
                      markerStart={edge.arrow === "both" ? `url(#${markerId})` : undefined}
                    />
                    <path
                      d={d}
                      pathLength={100}
                      stroke="#141414"
                      strokeWidth="5"
                      strokeLinecap="round"
                      className="research-signal"
                    />
                  </g>
                );
              })}
            </svg>

            {nodes.map((node) => {
              const box = boxes.get(node.id)!;
              return (
                <div
                  key={node.id}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActive(node.id)}
                  onPointerLeave={() => setActive(null)}
                  className={`absolute transition-opacity duration-300 ${
                    active && active !== node.id && !related.has(node.id) ? "opacity-30" : ""
                  }`}
                  style={{
                    left: unit(box.x - bounds.x),
                    top: unit(box.y - bounds.y),
                    width: unit(box.w),
                    height: unit(box.h),
                  }}
                >
                  {node.src ? (
                    <>
                      <ZoomPicture
                        src={node.src}
                        alt={node.label}
                        ratio={node.ratio}
                        className="rounded-lg shadow-[0_10px_30px_-12px_rgba(0,0,0,0.4)]"
                      />
                      {node.label ? (
                        <span
                          className="line-clamp-2 block font-medium leading-tight text-neutral-900"
                          style={{ fontSize: unit(15), marginTop: unit(8) }}
                        >
                          {node.label}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span
                      className="grid h-full w-full place-items-center rounded-lg bg-[#0b0b0b] text-center font-medium leading-tight text-white"
                      style={{ fontSize: unit(16), padding: unit(8) }}
                    >
                      {node.label}
                    </span>
                  )}
                </div>
              );
            })}

            {edges.map((edge) => {
              const from = boxes.get(edge.from);
              const to = boxes.get(edge.to);
              if (!edge.label || !from || !to) return null;
              const { mid } = edgePath(from, to);
              return (
                <span
                  key={edge.id}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#EAE9E5] text-neutral-700 transition-opacity duration-300 ${
                    active && !touches(edge) ? "opacity-15" : ""
                  }`}
                  style={{
                    left: unit(mid.x - bounds.x),
                    top: unit(mid.y - bounds.y),
                    fontSize: unit(14),
                    padding: `${unit(3)} ${unit(9)}`,
                  }}
                >
                  {edge.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      {caption ? (
        <figcaption className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-600">{caption}</figcaption>
      ) : null}
    </figure>
  );
}
