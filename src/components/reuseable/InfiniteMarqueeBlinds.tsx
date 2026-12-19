"use client";

import React, { useCallback, useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import UnderlineTextButton from "@/components/reuseable/UnderlineTextButton";
import { TransitionLink } from "@/components/transitions/PageTransitionContext";
import { setQStageCovered } from "@/lib/qStageEvents";
import type { CompanyMark, StoryCard } from "@/lib/cms/types";

// Client stories reel: a story card rides in this far below its row (as a share of
// the viewport height) and rises over the last RISE_SPAN (share of its column's
// width) of travel before its column is fully on screen — so every card that is
// fully visible, including at the very start and end of the reel, sits level.
// The lift is capped at MAX_LIFT_RATIO of the rise span, so on narrow (phone)
// columns the card doesn't climb steeply over a few pixels of sideways travel.
const STORY_LIFT = 0.28;
const RISE_SPAN = 0.6;
const MAX_LIFT_RATIO = 0.5;
// Timeline time spent resting on the last story once the reel has finished
const STORY_HOLD = 0.7;
// When every story already fits on screen nothing slides, so the next section
// follows almost as soon as the stories panel has risen
const STILL_HOLD = 0.1;
// Timeline position where the reel starts sliding (the panel has settled by then)
const REEL_START = 1.6;
// Pace: timeline time per vw the reel slides, and vh of scroll per timeline unit
const REEL_TIME_PER_VW = 2.7 / 150;
const REEL_TIME_PER_VW_MOBILE = 2.7 / 340;
const VH_PER_UNIT = 88;
// Width (vw) of the intro and story columns; keep in step with w-[88vw] md:w-[50vw]
const COLUMN_VW = 50;
const COLUMN_VW_MOBILE = 88;

/** How long the reel slides for, how long it rests, and how tall that makes the section. */
function reelTiming(storyCount: number, mobile: boolean) {
  const columnVw = mobile ? COLUMN_VW_MOBILE : COLUMN_VW;
  const travelVw = Math.max(0, columnVw * (storyCount + 1) - 100);
  const slide = travelVw * (mobile ? REEL_TIME_PER_VW_MOBILE : REEL_TIME_PER_VW);
  const hold = slide > 0 ? STORY_HOLD : STILL_HOLD;
  // 100vh for the sticky stage itself, the rest is scroll
  const heightVh = Math.round(100 + (REEL_START + slide + hold) * VH_PER_UNIT);
  return { slide, hold, heightVh };
}

// Artwork backgrounds for stories without a picture, used in turn
const STORY_GRADIENTS = [
  "radial-gradient(ellipse at 80% 20%, #4a3b32 0%, #1e1713 50%, #0d0a08 100%)",
  "radial-gradient(ellipse at 50% 15%, #b91c1c 0%, #450a0a 45%, #050505 100%)",
  "radial-gradient(ellipse at 60% 30%, #3f4740 0%, #1c221e 50%, #0a0d0b 100%)",
  "radial-gradient(ellipse at 70% 30%, #1e3a5f 0%, #0d1b2a 50%, #030712 100%)",
];

// The logo strip loops two copies of one group; short lists are repeated so a
// group still spans the screen
const MIN_LOGOS_PER_GROUP = 6;

// Shape of the artwork when a story has no picture (or it hasn't loaded yet)
const DEFAULT_ARTWORK_RATIO = 16 / 10;
// Pictures narrower than this get their text beside them on wide screens, so the
// picture can use the height of the screen
const PORTRAIT_RATIO = 0.9;
// Quotes longer than this use the column's full width and smaller type; every
// quote is shown in full, the artwork makes room for it
const LONG_QUOTE = 140;

/**
 * One client story: artwork plus project, quote and link. With a picture, the
 * artwork takes the picture's own proportions, as large as the column's width and
 * the screen's height allow, so the whole picture shows uncropped. It is only
 * darkened behind text.
 */
function StoryArticle({
  slide,
  gradient,
  ref,
}: {
  slide: StoryCard;
  gradient: string;
  ref: Ref<HTMLElement>;
}) {
  const [ratio, setRatio] = useState(DEFAULT_ARTWORK_RATIO);

  const measure = useCallback((img: HTMLImageElement | null) => {
    // Also called as the ref: a cached picture can finish before React attaches onLoad
    if (img?.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setRatio(img.naturalWidth / img.naturalHeight);
    }
  }, []);

  // Height of the text block, so the artwork above it can leave enough room
  const metaRef = useRef<HTMLDivElement>(null);
  const [metaHeight, setMetaHeight] = useState(0);
  useEffect(() => {
    const meta = metaRef.current;
    if (!meta) return;
    const observer = new ResizeObserver(() => setMetaHeight(meta.offsetHeight));
    observer.observe(meta);
    return () => observer.disconnect();
  }, []);

  const longQuote = slide.quote.length > LONG_QUOTE;
  const showBadge = Boolean(slide.badgeText) || !slide.image;
  const portrait = ratio < PORTRAIT_RATIO;

  // --reserve = the column's padding (8rem) plus the text under the artwork and the
  // gap between them; 160px = the padding alone, for text beside the artwork
  const artwork = (
    <div
      style={
        {
          "--ratio": ratio,
          "--reserve": `max(380px, calc(9.5rem + ${metaHeight}px))`,
        } as CSSProperties
      }
      className={`@container w-[min(100%,calc(max(160px,100vh-var(--reserve))*var(--ratio)))] ${
        portrait ? "xl:w-[min(60%,calc((100vh-160px)*var(--ratio)))] xl:shrink-0" : ""
      }`}
    >
      <div
        style={{ background: gradient, aspectRatio: ratio }}
        className="relative w-full rounded-lg md:rounded-xl overflow-hidden p-[6cqw] flex flex-col justify-between text-white shadow-xl"
      >
        {slide.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={measure}
            src={slide.image}
            alt=""
            onLoad={(event) => measure(event.currentTarget)}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ) : null}
        {showBadge ? (
          <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
        ) : null}
        {slide.heroText ? (
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
        ) : null}

        {showBadge ? (
          <div className="relative z-10 max-w-[320px]">
            <div className="w-6 h-6 mb-3 opacity-90 text-white">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
                <circle cx="6" cy="12" r="3" />
                <circle cx="12" cy="6" r="3" />
                <circle cx="18" cy="12" r="3" />
              </svg>
            </div>
            <span className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-white/90 leading-tight block">
              {slide.badgeText}
            </span>
          </div>
        ) : null}

        {/* Sized from the artwork's own width (cqw) so it always fits */}
        {slide.heroText ? (
          <h3 className="relative z-10 mt-auto text-[7.2cqw] @sm:text-[8cqw] font-normal tracking-tight text-white leading-[1.05]">
            {slide.heroText}
          </h3>
        ) : null}
      </div>
    </div>
  );

  return (
    <article
      ref={ref}
      className={`w-full will-change-transform ${
        longQuote ? "max-w-full" : "max-w-[min(100%,calc((100vh-380px)*1.6))]"
      } ${portrait ? "xl:max-w-full xl:flex xl:items-end xl:justify-center xl:gap-8" : ""}`}
    >
      {artwork}

      {/* Story meta: project, client quote, attribution, link */}
      <div
        ref={metaRef}
        className={`mt-5 md:mt-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 ${
          portrait ? "xl:mt-0 xl:min-w-0 xl:flex-1 xl:flex-col xl:items-start xl:gap-6" : ""
        }`}
      >
        <div
          className={`min-w-0 ${longQuote ? "sm:flex-1" : "max-w-md"} ${portrait ? "xl:flex-none" : ""}`}
        >
          <h4 className="text-2xl md:text-3xl font-normal tracking-tight text-[#141414] leading-tight">
            {slide.title}
          </h4>
          <p
            className={`mt-2 text-sm text-neutral-600 leading-snug ${
              longQuote ? "2xl:text-base" : "md:text-base"
            }`}
          >
            &ldquo;{slide.quote}&rdquo;
          </p>
          <span className="mt-2 block font-mono text-[10px] md:text-[11px] uppercase tracking-wider text-neutral-500">
            {slide.clientName} · {slide.role}
          </span>
        </div>

        <UnderlineTextButton
          as={TransitionLink}
          text="Explore Project"
          href={slide.href || "/work"}
          className="shrink-0 self-start sm:self-auto border-black text-[#141414] hover:border-neutral-500"
        />
      </div>
    </article>
  );
}

export default function InfiniteMarqueeBlinds({
  stories,
  companies,
}: {
  /** Client stories reel (admin → Client stories) */
  stories: StoryCard[];
  /** "Companies we've worked with" strip (admin → Companies) */
  companies: CompanyMark[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const marqueeTrackReverseRef = useRef<HTMLDivElement>(null);
  const blindsContainerRef = useRef<HTMLDivElement>(null);
  const overlayWrapperRef = useRef<HTMLDivElement>(null);
  const slatRefs = useRef<HTMLDivElement[]>([]);
  const storiesTrackRef = useRef<HTMLDivElement>(null);
  const storyColumnRefs = useRef<(HTMLDivElement | null)[]>([]);
  const storyCardRefs = useRef<(HTMLElement | null)[]>([]);

  slatRefs.current = [];

  const addToSlatRefs = (el: HTMLDivElement | null) => {
    if (el && !slatRefs.current.includes(el)) {
      slatRefs.current.push(el);
    }
  };

  const storyCount = stories.length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    // Rebuilt when the layout switches between phone and desktop columns
    const mm = gsap.matchMedia(containerRef);
    mm.add({ desktop: "(min-width: 48rem)", mobile: "not all and (min-width: 48rem)" }, (context) => {
      const timing = reelTiming(storyCount, Boolean(context.conditions?.mobile));

      // 1. Dual Infinite Horizontal Marquee Loops
      const marqueeLoops: gsap.core.Tween[] = [];
      if (marqueeTrackRef.current) {
        marqueeLoops.push(
          gsap.to(marqueeTrackRef.current, {
            xPercent: -50,
            repeat: -1,
            duration: 105, // 3 phrase copies per half -> same px/s as 4 copies over 140s
            ease: "none",
            force3D: true,
            paused: true, // resumed by the visibility trigger below
          }),
        );
      }

      if (marqueeTrackReverseRef.current) {
        gsap.set(marqueeTrackReverseRef.current, {
          xPercent: -50,
          force3D: true,
        });
        marqueeLoops.push(
          gsap.to(marqueeTrackReverseRef.current, {
            xPercent: 0,
            repeat: -1,
            duration: 45,
            ease: "none",
            force3D: true,
            paused: true, // resumed by the visibility trigger below
          }),
        );
      }

      // Only run the marquee loops while the section is on screen
      if (containerRef.current && marqueeLoops.length) {
        ScrollTrigger.create({
          trigger: containerRef.current,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) =>
            marqueeLoops.forEach((loop) =>
              self.isActive ? loop.resume() : loop.pause(),
            ),
        });
      }

      // 2. Master scroll timeline (the stage is CSS-sticky for the whole wrapper):
      // - Phase A: Blinds close bottom-to-top wiping into the light section.
      // - Phase B: The client stories panel rises into place.
      // - Phase C: The stories reel slides sideways; each story card rides in
      //   lower from the right and rises into line as it reaches the middle.
      if (!containerRef.current || slatRefs.current.length === 0) return;

      const track = storiesTrackRef.current;
      const columns = storyColumnRefs.current.filter(Boolean) as HTMLDivElement[];
      const cards = storyCardRefs.current.filter(Boolean) as HTMLElement[];

      // Column positions and the viewport size are cached (and re-measured on
      // refresh) so the per-frame rise only does arithmetic — no layout reads while
      // scrolling, and a mobile address bar showing/hiding (which changes
      // innerHeight mid-scroll without a refresh) can't make the cards jump.
      const setCardY = cards.map((card) => gsap.quickSetter(card, "y", "px"));
      let columnBoxes: { left: number; width: number; span: number; lift: number }[] = [];
      let viewportWidth = window.innerWidth;
      const measureColumns = () => {
        viewportWidth = window.innerWidth;
        const maxLift = window.innerHeight * STORY_LIFT;
        columnBoxes = columns.map((column) => {
          const width = column.offsetWidth;
          const span = Math.max(1, RISE_SPAN * width);
          return {
            left: column.offsetLeft,
            width,
            span,
            lift: Math.min(maxLift, span * MAX_LIFT_RATIO),
          };
        });
      };
      const updateRise = () => {
        if (!track) return;
        const x = Number(gsap.getProperty(track, "x")) || 0;
        columnBoxes.forEach(({ left, width, span, lift }, i) => {
          // 0 once the column is fully on screen (its left edge at or before vw - width)
          const restLeft = viewportWidth - width;
          const t = gsap.utils.clamp(0, 1, (left + x - restLeft) / span);
          setCardY[i]?.(Math.round(lift * t * t)); // eases out as the card settles into line
        });
      };

      // Once every blind has closed, the opaque panel fully covers the sticky 3D Q
      // behind this section, so the Q can pause rendering until it is uncovered.
      const COVERED_AT = 1.35;
      let qCovered = false;
      const masterTl = gsap.timeline({
        onUpdate: () => {
          const covered = masterTl.time() >= COVERED_AT;
          if (covered !== qCovered) {
            qCovered = covered;
            setQStageCovered(covered);
          }
          updateRise();
        },
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom bottom", // the wrapper's height comes from reelTiming()
          // Touch flicks scroll fast; a shorter catch-up keeps the reel from
          // trailing the finger past the end of the section
          scrub: ScrollTrigger.isTouch === 1 ? 0.4 : 1,
          invalidateOnRefresh: true,
          onRefresh: () => {
            measureColumns();
            updateRise();
          },
        },
      });

      // Step 1: Blinds close (duration: 1.0)
      masterTl.to(
        slatRefs.current,
        {
          scaleY: 1.05,
          stagger: {
            each: 0.08,
            from: "end",
          },
          duration: 1.0,
          ease: "power2.inOut",
        },
        0,
      );

      // Step 2: Overlay emerges smoothly (starts at 0.70)
      if (overlayWrapperRef.current) {
        masterTl.fromTo(
          overlayWrapperRef.current,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: 0.8,
            ease: "power2.out",
          },
          0.7,
        );
      }

      // Step 3: The reel slides left until the last story reaches the right edge
      if (track && timing.slide > 0) {
        masterTl.to(
          track,
          {
            x: () => -Math.max(0, track.scrollWidth - window.innerWidth),
            duration: timing.slide,
            ease: "none",
          },
          REEL_START,
        );
      }

      // Step 4: Hold on the last story so it settles (and can be read) before the
      // stage un-sticks and the next section scrolls over it
      masterTl.to({}, { duration: timing.hold }, REEL_START + timing.slide);

      measureColumns();
      updateRise();

      return () => setQStageCovered(false);
    });

    return () => mm.revert();
  }, [storyCount]);

  const marqueeText = "IMPACT + INSPIRE + INNOVATE + ";
  // 3 copies per half keeps each half wider than any screen (no seam) while
  // keeping the painted layer small; the loop duration scales to match speed
  const repeatedText = Array(3).fill(marqueeText).join("");

  const logoGroup =
    companies.length > 0
      ? Array.from(
          { length: Math.ceil(MIN_LOGOS_PER_GROUP / companies.length) * companies.length },
          (_, i) => companies[i % companies.length]
        )
      : [];

  const renderCompany = (company: CompanyMark) =>
    company.logo ? (
      // White silhouette so every logo matches the strip
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={company.logo}
        alt={company.name}
        className="h-7 sm:h-8 md:h-9 w-auto max-w-[200px] object-contain brightness-0 invert"
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    ) : (
      <span className="whitespace-nowrap text-xl sm:text-2xl md:text-[1.7rem] font-bold uppercase leading-none tracking-[0.22em]">
        {company.name}
      </span>
    );

  return (
    <div
      ref={containerRef}
      className="relative w-full h-(--stage-h-mobile) md:h-(--stage-h)"
      // As much scroll as the blinds and the stories need: with one story on a wide
      // screen there is nothing to slide, so the next section comes right after it
      style={
        {
          "--stage-h": `${reelTiming(storyCount, false).heightVh}vh`,
          "--stage-h-mobile": `${reelTiming(storyCount, true).heightVh}vh`,
        } as CSSProperties
      }
    >
      {/* CSS sticky stage (instead of a GSAP pin) so the hand-off to the next
          section is done by the browser and can't lag behind the scroll */}
      <div className="sticky top-0 w-full h-screen text-white overflow-hidden font-[family-name:var(--font-familjen)] select-none">
        {/* ----------------- SECTION 1: DUAL MARQUEE BACKGROUND ----------------- */}
        <div className="relative z-10 w-full h-full flex flex-col justify-center gap-6 md:gap-14 overflow-hidden">
          {/* Background Corner Slogan (only with companies to show) */}
          {companies.length > 0 ? (
            <div className="absolute top-8 left-6 md:left-12 z-10 mt-15">
              <span className="font-mono text-xs uppercase tracking-widest text-neutral-400 block max-w-[180px] leading-relaxed">
                COMPANIES
                <br />
                WE&apos;VE WORKED WITH
              </span>
            </div>
          ) : null}

          {/* Row 1: Primary Slogan Marquee (Scrolls Left) */}
          <div className="w-full overflow-hidden flex items-center">
            <div
              ref={marqueeTrackRef}
              className="flex whitespace-nowrap will-change-transform py-4"
            >
              <span className="text-4xl md:text-[6.5rem] font-normal tracking-tighter uppercase leading-none text-white px-4">
                {repeatedText}
              </span>
              <span className="text-4xl md:text-[6.5rem] font-normal tracking-tighter uppercase leading-none text-white px-4">
                {repeatedText}
              </span>
            </div>
          </div>

          {/* Row 2: Reverse Logos Marquee (Scrolls Right) */}
          {logoGroup.length > 0 ? (
            <div className="w-full overflow-hidden flex items-center py-4">
              <div
                ref={marqueeTrackReverseRef}
                className="flex whitespace-nowrap will-change-transform items-center"
              >
                <div className="flex items-center gap-12 md:gap-20 px-6 shrink-0">
                  {logoGroup.map((company, i) => (
                    <div
                      key={`brand-1-${i}`}
                      aria-hidden={i >= companies.length || undefined}
                      className="flex items-center text-neutral-400 hover:text-white transition-colors duration-200 opacity-70 hover:opacity-100"
                    >
                      {renderCompany(company)}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-12 md:gap-20 px-6 shrink-0">
                  {logoGroup.map((company, i) => (
                    <div
                      key={`brand-2-${i}`}
                      aria-hidden={true}
                      className="flex items-center text-neutral-400 hover:text-white transition-colors duration-200 opacity-70 hover:opacity-100"
                    >
                      {renderCompany(company)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* ----------------- SECTION 2: VENETIAN BLINDS WIPING SLATS ----------------- */}
        <div
          ref={blindsContainerRef}
          className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between h-[calc(100%+4px)]"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              ref={addToSlatRefs}
              data-theme="light"
              className="w-full h-[20.5%] bg-[#EAE9E5] origin-bottom scale-y-0 will-change-transform"
            />
          ))}
        </div>

        {/* ----------------- SECTION 3: CLIENT STORIES — HORIZONTAL SCROLL REEL ----------------- */}
        <div
          ref={overlayWrapperRef}
          data-theme="light"
          className="absolute inset-0 z-30 w-full h-full bg-[#EAE9E5] text-[#141414] pointer-events-auto overflow-hidden will-change-transform"
        >
          <div ref={storiesTrackRef} className="flex h-full w-max will-change-transform">
            {/* Intro column */}
            <div className="relative h-full w-[88vw] md:w-[50vw] shrink-0 flex [align-items:safe_center] justify-center px-6 md:px-[4vw] pt-24 pb-8">
              <div>
                <h2 className="text-[2.6rem] sm:text-6xl md:text-[5.4vw] font-normal tracking-tight text-[#141414] leading-[0.92] mb-8 lg:mb-12">
                  Client Stories <br />
                  <span className="text-[#141414]">&amp; explorations</span>
                </h2>

                <UnderlineTextButton
                  text="A Few Words From Clients"
                  href="#testimonials"
                  className="border-black text-[#141414] hover:border-neutral-500"
                />
              </div>
            </div>

            {/* One column per client story, separated by hairlines */}
            {stories.map((slide, idx) => (
              <div
                key={slide.id}
                ref={(el) => {
                  storyColumnRefs.current[idx] = el;
                }}
                className="relative h-full w-[88vw] md:w-[50vw] shrink-0 border-l border-black/10 flex [align-items:safe_center] justify-center px-5 sm:px-8 md:px-[4vw] pt-24 pb-8"
              >
                <StoryArticle
                  ref={(el) => {
                    storyCardRefs.current[idx] = el;
                  }}
                  slide={slide}
                  gradient={STORY_GRADIENTS[idx % STORY_GRADIENTS.length]}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
