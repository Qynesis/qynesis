"use client";

import { useEffect, useState } from "react";

type Heading = { id: string; text: string };
type LenisLike = { scrollTo: (target: HTMLElement, options?: { offset?: number }) => void };

const TICKS = 5;
const OFFSET = 110;

/**
 * Contents of the article drawn as a ruler (the same marks as the services
 * list): long marks are headings, the short marks after each one fill up while
 * that part is being read.
 */
export default function ReadingRuler({ headings, endId }: { headings: Heading[]; endId: string }) {
  const [reached, setReached] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const stops = [...headings.map((heading) => heading.id), endId].map(
        (id) => document.getElementById(id)?.getBoundingClientRect().top ?? 0,
      );
      const line = window.innerHeight * 0.4;
      let value = 0;
      for (let i = 0; i < stops.length - 1; i++) {
        const progress = (line - stops[i]) / Math.max(1, stops[i + 1] - stops[i]);
        if (progress > 0) value = i * TICKS + Math.min(TICKS, 1 + Math.floor(progress * TICKS));
      }
      setReached(value);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings, endId]);

  const goTo = (event: React.MouseEvent, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
    if (lenis) lenis.scrollTo(target, { offset: -OFFSET });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - OFFSET, behavior: "smooth" });
  };

  return (
    <nav aria-label="In this article">
      <ol>
        {headings.map((heading, index) => {
          const current = reached > index * TICKS && reached <= (index + 1) * TICKS;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={(event) => goTo(event, heading.id)}
                aria-current={current ? "location" : undefined}
                className={`grid grid-cols-[2.25rem_1fr] items-center text-sm leading-snug no-underline transition-colors duration-300 hover:text-neutral-950 ${
                  current ? "text-neutral-950" : "text-neutral-500"
                }`}
              >
                <Tick long on={reached > index * TICKS} />
                <span className="py-0.5">{heading.text}</span>
              </a>
              <span aria-hidden="true" className="block">
                {Array.from({ length: TICKS - 1 }, (_, tick) => (
                  <span key={tick} className="flex h-2.5 items-center">
                    <Tick on={reached > index * TICKS + tick + 1} />
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Tick({ long = false, on }: { long?: boolean; on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`block h-px bg-neutral-950 transition-opacity duration-300 ${long ? "w-6" : "w-3"} ${
        on ? "opacity-100" : "opacity-25"
      }`}
    />
  );
}
