"use client";

import React, { useRef, useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TransitionLink } from "@/components/transitions/PageTransitionContext";
import { ArrowUpRight, AudioWaveform, Cctv, Eraser, Mic, ScanText, Tags, type LucideIcon } from "lucide-react";
import FocusInContractText from "@/components/reuseable/FocusInContractText";
import curvedRibbonGallery, { CurvedRibbonController } from "@/components/reuseable/curvedRibbonGallery";
import { PROJECTS, ProjectData } from "@/data/projects";
import { TEAM_MEMBERS, TeamMember } from "@/data/team";
import { AI_HELIX_IMAGES } from "@/data/aiModels";
import type { AiCard, HomeProject } from "@/lib/cms/types";
import { afterAppReady } from "@/lib/appReady";

export { PROJECTS, type ProjectData, TEAM_MEMBERS, type TeamMember };

// Icon for an AI model card, from what the model does (cards are edited in
// the admin panel, so their order says nothing), else from its type
const AI_ICON_RULES: [RegExp, LucideIcon][] = [
  [/ocr|image.to.text|scan|document/i, ScanText],
  [/speech|voice.to.text|transcri|dictat/i, Mic],
  [/voice|audio|sound|wake/i, AudioWaveform],
  [/camera|object|detect|surveil|track/i, Cctv],
  [/background|segment|eras|remov|cut.?out/i, Eraser],
  [/classif|tag|label|categor/i, Tags],
];
const AI_MODALITY_ICONS: Record<AiCard["modality"], LucideIcon> = {
  Vision: Cctv,
  Audio: AudioWaveform,
  Multimodal: ScanText,
};
const aiIconFor = (model: AiCard): LucideIcon =>
  AI_ICON_RULES.find(([pattern]) => pattern.test(`${model.title} ${model.task}`))?.[1] ??
  AI_MODALITY_ICONS[model.modality] ??
  Tags;

// Scroll left after the last tile settles, before the slide to the AI panel
const WORK_HOLD = 420;
// How far each tile's image drifts inside its frame (share of the tile height)
const TILE_PARALLAX = 0.06;
const TILE_RADIUS = "16px";

// Bento layout per tile: one column on phones, two on tablets, a 12-column grid
// on desktop (big tile left over two small ones, then a short and a wide tile)
const TILE_LAYOUT = [
  "aspect-[4/5] md:col-span-2 md:aspect-[16/9] lg:col-span-7 lg:row-span-2 lg:aspect-auto",
  "aspect-[4/3] lg:col-span-5 lg:aspect-auto",
  "aspect-[4/3] lg:col-span-5 lg:aspect-auto",
  "aspect-[4/3] lg:col-span-5 lg:aspect-auto",
  "aspect-[4/3] md:col-span-2 md:aspect-[16/9] lg:col-span-7 lg:aspect-auto",
];

export default function GallerySection({
  projects: GALLERY_PROJECTS,
  aiModels,
}: {
  /** Selected work on the home page (admin → Projects, "Home" on) */
  projects: HomeProject[];
  /** Cards at the end of the AI section (admin → AI models) */
  aiModels: AiCard[];
}) {
  const outerWrapperRef = useRef<HTMLDivElement>(null);
  const stickyContainerRef = useRef<HTMLDivElement>(null);
  const foregroundTrackRef = useRef<HTMLDivElement>(null);

  // Work grid: the content block scrolls up inside the pinned stage
  const workContentRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // Discover Section Refs
  const editorialTextRef = useRef<HTMLDivElement>(null);
  const designLineRef = useRef<HTMLDivElement>(null);
  const motionLineRef = useRef<HTMLDivElement>(null);
  const helixCanvasRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const gridCardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const gridButtonRef = useRef<HTMLDivElement>(null);
  const helixControllerRef = useRef<CurvedRibbonController | null>(null);
  // Latest scroll progress of the helix phase, applied when the helix is created lazily
  const helixProgressRef = useRef(0);

  gridCardRefs.current = [];

  const [isBtnHovered, setIsBtnHovered] = useState(false);
  // How far the work grid has to scroll to show its bottom (more on phones,
  // where the tiles stack); measured after layout
  const [workTravel, setWorkTravel] = useState(0);

  // Scroll distribution
  const projectsScrollDistance = workTravel + WORK_HOLD; // work grid scrolls through
  const overviewSlideDistance = 1400;  // transition to discover panel
  const helixScrollDistance = 3400;    // 3D spiral ascends from bottom to top
  const gridRevealDistance = 2200;     // 6 projects fly in from every corner

  const totalExtraScroll =
    projectsScrollDistance +
    overviewSlideDistance +
    helixScrollDistance +
    gridRevealDistance;

  // Measure the work grid against the stage
  useEffect(() => {
    const content = workContentRef.current;
    const sticky = stickyContainerRef.current;
    if (!content || !sticky) return;
    const measure = () => {
      const travel = Math.max(0, content.offsetHeight - sticky.clientHeight);
      // Rounded so sub-pixel layout changes don't rebuild the scroll timeline
      setWorkTravel(Math.ceil(travel / 20) * 20);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(content);
    ro.observe(sticky);
    return () => ro.disconnect();
  }, []);

  // Initialize the WebGL Curved Ribbon Gallery lazily: only once the intro has
  // finished and this section is within ~2 screens, so its shader compile and
  // image uploads never compete with the intro or the sections above. Kept out
  // of the timeline effect so re-measuring the grid never rebuilds the helix.
  useEffect(() => {
    const createHelix = () => {
      if (!helixCanvasRef.current || helixControllerRef.current) return;
      const imageElements: HTMLImageElement[] = AI_HELIX_IMAGES.map((src) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        img.src = src;
        return img;
      });

      try {
        const controller = curvedRibbonGallery({
          element: helixCanvasRef.current,
          images: {
            elements: imageElements,
            width: 330,
            aspectRatio: 16 / 10,
            borderRadius: 16,
          },
          gap: 32,
          dividers: true,
          perspective: 1250,
          drag: false,
          scroll: false,
          y: 160,
          z: 540,
          backCardVisible: true,
          theme: "dark",
          // Zoom the helix out on narrower screens so it fits (1:1 from 1300px up)
          fitWidth: 1300,
          minScale: 0.4,
          maxPixelRatio: 1.5,
        });

        controller.seek(helixProgressRef.current);
        helixControllerRef.current = controller;
      } catch (err) {
        console.error("Helix initialization error:", err);
      }
    };

    let cancelHelix: (() => void) | null = null;
    const helixNearObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || cancelHelix) return;
        helixNearObserver.disconnect();
        cancelHelix = afterAppReady(createHelix, { timeout: 400 });
      },
      { rootMargin: "200% 0px 200% 0px" }
    );
    if (outerWrapperRef.current) helixNearObserver.observe(outerWrapperRef.current);

    return () => {
      helixNearObserver.disconnect();
      cancelHelix?.();
      if (helixControllerRef.current) {
        helixControllerRef.current.destroy();
        helixControllerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const outer = outerWrapperRef.current;
      const sticky = stickyContainerRef.current;
      const foregroundTrack = foregroundTrackRef.current;
      const content = workContentRef.current;

      if (!outer || !sticky || !foregroundTrack || !content) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // ── WORK GRID ─────────────────────────────────────────────────────────
      const tiles = tileRefs.current.filter((t): t is HTMLAnchorElement => !!t);
      const tileImgs = tiles.map((t) => t.querySelector<HTMLElement>("[data-tile-img]"));
      const tileFades = tiles.map((t) => t.querySelectorAll<HTMLElement>("[data-tile-fade]"));
      const revealed = tiles.map(() => reduceMotion);

      // Tiles start masked from below; each unmasks once as it comes on screen
      // (time-based, so a tile is never left half-open mid-scroll)
      if (!reduceMotion) {
        gsap.set(tiles, { clipPath: `inset(100% 0% 0% 0% round ${TILE_RADIUS})` });
        gsap.set(tileImgs, { scale: 1.4 });
        tileFades.forEach((els) => gsap.set(els, { autoAlpha: 0, y: 16 }));
      }
      const revealTile = (i: number) => {
        revealed[i] = true;
        gsap.to(tiles[i], {
          clipPath: `inset(0% 0% 0% 0% round ${TILE_RADIUS})`,
          duration: 1.1,
          ease: "power4.inOut",
        });
        if (tileImgs[i]) gsap.to(tileImgs[i], { scale: 1.15, duration: 1.6, ease: "power3.out" });
        gsap.to(tileFades[i], { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, delay: 0.45 });
      };

      // The grid scrolls up 1:1 with the page while the stage is pinned
      const getTravel = () => Math.max(0, content.offsetHeight - sticky.clientHeight);
      gsap.to(content, {
        y: () => -getTravel(),
        ease: "none",
        scrollTrigger: {
          trigger: outer,
          start: "top top",
          end: () => `+=${Math.max(1, getTravel())}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      // Reveal + image parallax from cached layout (no layout reads per frame)
      const setImgY = tileImgs.map((img) => (img ? gsap.quickSetter(img, "yPercent") : null));
      let outerTop = 0;
      let viewH = window.innerHeight;
      let tileBoxes: { top: number; height: number }[] = [];
      const measureTiles = () => {
        outerTop = outer.getBoundingClientRect().top + window.scrollY;
        viewH = sticky.clientHeight || window.innerHeight;
        tileBoxes = tiles.map((t) => {
          let top = 0;
          let el: HTMLElement | null = t;
          while (el && el !== content) {
            top += el.offsetTop;
            el = el.offsetParent as HTMLElement | null;
          }
          return { top, height: t.offsetHeight };
        });
      };
      const updateTiles = () => {
        // Stage top on screen: below the fold while entering, 0 once pinned
        const stageTop = Math.max(0, outerTop - window.scrollY);
        const contentY = Number(gsap.getProperty(content, "y")) || 0;
        tiles.forEach((_, i) => {
          const box = tileBoxes[i];
          if (!box) return;
          const top = stageTop + contentY + box.top;
          if (!revealed[i] && top < viewH * 0.88 && top + box.height > 0) revealTile(i);
          if (!reduceMotion) {
            // -1 when the tile is above centre, 1 below; the image lags the frame
            const c = (top + box.height / 2 - viewH / 2) / (viewH / 2 + box.height / 2);
            setImgY[i]?.(-Math.max(-1, Math.min(1, c)) * TILE_PARALLAX * 100);
          }
        });
      };
      ScrollTrigger.create({
        trigger: outer,
        start: "top bottom",
        end: "bottom top",
        onUpdate: updateTiles,
        onRefresh: () => {
          measureTiles();
          updateTiles();
        },
      });

      // ── AI SHOWCASE (built at 0, placed after the work grid) ────────────────
      const slideDuration = 3;
      const helixDuration = 8;

      // 6 corners flight direction vectors matching TRIONN
      const flyDirections = [
        { x: -950, y: -620, rotate: -14 }, // Card 0: Top-Left
        { x: 0,    y: -850, rotate: 0 },   // Card 1: Top-Center
        { x: 950,  y: -620, rotate: 14 },  // Card 2: Top-Right
        { x: -950, y: 620,  rotate: 10 },  // Card 3: Bottom-Left
        { x: 0,    y: 850,  rotate: 0 },   // Card 4: Bottom-Center
        { x: 950,  y: 620,  rotate: -10 }, // Card 5: Bottom-Right
      ];

      // Set initial off-screen positions for cards before they fly in
      gridCardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const dir = flyDirections[idx] || flyDirections[0];
        gsap.set(cardEl, {
          x: dir.x,
          y: dir.y,
          rotation: dir.rotate,
          scale: 0.82,
          opacity: 0,
        });
      });

      if (gridButtonRef.current) {
        gsap.set(gridButtonRef.current, { opacity: 0, y: 25, scale: 0.95 });
      }

      const ai = gsap.timeline();

      // PHASE 2: GALLERY -> DISCOVER PANEL HORIZONTAL SLIDE
      ai.to(foregroundTrack, { xPercent: -50, ease: "power2.inOut", duration: slideDuration }, 0);

      // PARALLAX TEXT TRAVEL IN OPPOSING DIRECTIONS: FULL OUTSIDE VIEWPORT -> FULL OUTSIDE VIEWPORT
      const textTravelStart = 0;
      const textTravelDuration = slideDuration + helixDuration * 0.85;

      const getDesignOffscreen = () => {
        const width = designLineRef.current?.offsetWidth || window.innerWidth * 0.6;
        return (window.innerWidth + width) / 2 + 100;
      };

      const getMotionOffscreen = () => {
        const width = motionLineRef.current?.offsetWidth || window.innerWidth * 0.6;
        return (window.innerWidth + width) / 2 + 100;
      };

      if (designLineRef.current) {
        ai.fromTo(
          designLineRef.current,
          { x: () => -getDesignOffscreen() },
          {
            x: () => getDesignOffscreen(),
            ease: "none",
            duration: textTravelDuration,
          },
          textTravelStart
        );
      }

      if (motionLineRef.current) {
        ai.fromTo(
          motionLineRef.current,
          { x: () => getMotionOffscreen() },
          {
            x: () => -getMotionOffscreen(),
            ease: "none",
            duration: textTravelDuration,
          },
          textTravelStart
        );
      }

      // PHASE 3: HELIX SPIRAL ASCENDS FROM BOTTOM TO TOP ON SCROLL
      const helixStartTime = slideDuration * 0.75;
      const helixProgressObj = { p: 0 };

      ai.to(
        helixProgressObj,
        {
          p: 1.0,
          ease: "none",
          duration: helixDuration,
          onUpdate: function () {
            helixProgressRef.current = helixProgressObj.p;
            helixControllerRef.current?.seek(helixProgressObj.p);
          },
        },
        helixStartTime
      );

      // PHASE 4: WHEN HELIX IS COMPLETE -> AI MODEL CARDS FLY IN FROM MULTIPLE CORNERS
      const revealStartTime = helixStartTime + helixDuration * 0.85;

      // 1. Helix canvas fades out
      if (helixCanvasRef.current) {
        ai.to(
          helixCanvasRef.current,
          { opacity: 0, scale: 1.06, ease: "power2.inOut", duration: 1.8 },
          revealStartTime
        );
      }

      // 2. "AI DEVELOPMENT" text fades out completely
      if (editorialTextRef.current) {
        ai.to(
          editorialTextRef.current,
          { opacity: 0, scale: 0.94, ease: "power2.in", duration: 1.4 },
          revealStartTime
        );
      }

      // 3. Make grid container active
      if (gridContainerRef.current) {
        ai.set(gridContainerRef.current, { opacity: 1 }, revealStartTime);
      }

      // 4. Staggered flight of cards from every corner
      const cardFlyStagger = 0.55;
      const cardFlyDuration = 2.0;

      gridCardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const dir = flyDirections[idx] || flyDirections[0];
        ai.fromTo(
          cardEl,
          {
            x: dir.x,
            y: dir.y,
            rotation: dir.rotate,
            scale: 0.82,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            ease: "power3.out",
            duration: cardFlyDuration,
          },
          revealStartTime + 0.3 + idx * cardFlyStagger
        );
      });

      // 5. Button emerges under assembled 6 AI model cards
      if (gridButtonRef.current) {
        ai.fromTo(
          gridButtonRef.current,
          { opacity: 0, y: 25, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1, ease: "power2.out", duration: 1.2 },
          revealStartTime + 0.3 + 6 * cardFlyStagger
        );
      }

      // PHASE 1 gets the same scroll-per-unit as the AI phases, so the slide
      // starts right after the work grid has scrolled through and held
      const aiScrollDistance = overviewSlideDistance + helixScrollDistance + gridRevealDistance;
      const projectsDuration = (ai.duration() * projectsScrollDistance) / aiScrollDistance;

      const tl = gsap.timeline({
        scrollTrigger: {
          id: "gallery-sticky-timeline",
          trigger: outer,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.0,
          invalidateOnRefresh: true,
        },
      });
      tl.to({}, { duration: projectsDuration }, 0);
      tl.add(ai, projectsDuration);
    }, outerWrapperRef);

    return () => ctx.revert();
  }, [projectsScrollDistance, overviewSlideDistance, helixScrollDistance, gridRevealDistance]);

  return (
    <div
      ref={outerWrapperRef}
      data-theme="dark"
      className="relative w-full bg-transparent"
      style={{ height: `calc(100vh + ${totalExtraScroll}px)` }}
    >
      <div
        ref={stickyContainerRef}
        data-theme="dark"
        className="sticky top-0 w-full h-screen overflow-hidden bg-transparent text-white select-none font-[family-name:var(--font-familjen)]"
      >
        <div
          ref={foregroundTrackRef}
          className="absolute inset-0 z-20 w-[200vw] h-full flex will-change-transform"
        >
          {/* SLIDE 1: SELECTED WORK — BENTO GRID (scrolls up inside the pinned stage) */}
          <div className="relative w-[100vw] h-full shrink-0 overflow-hidden bg-[#070707] text-white">
            {/* Soft light so the black isn't flat */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_10%,rgba(255,255,255,0.07),transparent_55%)]"
            />

            <div
              ref={workContentRef}
              className="absolute inset-x-0 top-0 px-5 pt-24 pb-10 will-change-transform md:px-10 md:pb-14 lg:px-16"
            >
              {/* HEADER */}
              <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] text-white/50">
                    Portfolio
                  </p>
                  <h2 className="mt-2 text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight leading-none">
                    Selected work
                    <sup className="ml-1.5 align-super font-mono text-xs md:text-sm text-white/50 tabular-nums">
                      ({String(GALLERY_PROJECTS.length).padStart(2, "0")})
                    </sup>
                  </h2>
                </div>
                <div className="flex flex-col gap-5 md:items-end">
                  <p className="max-w-md text-sm md:text-base leading-relaxed text-white/60 md:text-right text-balance">
                    Websites, apps and brands we designed and built end to end.
                  </p>
                  <SeeAllWorkButton className="hidden md:inline-flex" />
                </div>
              </div>

              {/* BENTO GRID */}
              <div className="mt-8 grid grid-cols-1 gap-3 md:mt-12 md:grid-cols-2 md:gap-4 lg:grid-cols-12 lg:grid-rows-[clamp(220px,32vh,360px)_clamp(220px,32vh,360px)_clamp(280px,44vh,480px)]">
                {GALLERY_PROJECTS.map((proj, idx) => (
                  <TransitionLink
                    key={proj.id}
                    ref={(el) => {
                      tileRefs.current[idx] = el;
                    }}
                    href="/work"
                    aria-label={`${proj.title}, ${proj.category}, ${proj.year}. See our work`}
                    className={`group/tile relative block overflow-hidden rounded-2xl bg-neutral-900 text-white no-underline ${TILE_LAYOUT[idx] ?? TILE_LAYOUT[1]}`}
                  >
                    {/* Hover zoom on a wrapper: the image itself is driven by GSAP */}
                    <div className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/tile:scale-[1.04]">
                      <img
                        data-tile-img
                        src={proj.image}
                        alt=""
                        draggable={false}
                        className="absolute inset-0 h-full w-full object-cover will-change-transform"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />

                    {/* Top: index + year */}
                    <div
                      data-tile-fade
                      className="absolute inset-x-4 top-4 flex items-center justify-between font-mono text-[10px] md:text-[11px] tabular-nums md:inset-x-6 md:top-6"
                    >
                      <span className="rounded-full border border-white/25 bg-black/35 px-2.5 py-1">{proj.indexStr}</span>
                      <span className="rounded-full border border-white/25 bg-black/35 px-2.5 py-1">{proj.year}</span>
                    </div>

                    {/* Bottom: category, title, arrow */}
                    <div
                      data-tile-fade
                      className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 md:inset-x-6 md:bottom-6"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] md:text-[11px] uppercase tracking-widest text-white/70">
                          {proj.category}
                        </p>
                        <h3 className="mt-1.5 text-2xl md:text-3xl lg:text-[clamp(1.6rem,2.3vw,2.5rem)] font-normal leading-[1.05] tracking-tight">
                          {proj.title}
                        </h3>
                        {idx === 0 && (
                          <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-white/70 md:block">
                            {proj.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black md:h-12 md:w-12">
                        <ArrowUpRight className="size-4 md:size-5 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/tile:rotate-45" />
                      </span>
                    </div>
                  </TransitionLink>
                ))}
              </div>

              {/* FOOTER */}
              <div className="mt-8 flex items-center justify-center md:mt-10 md:justify-start">
                <div className="hidden items-center gap-3.5 text-white/60 md:flex">
                  {/* Mouse with a rolling wheel */}
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-[22px] shrink-0 justify-center rounded-full border border-white/50"
                  >
                    <span className="mt-1.5 h-2 w-[3px] rounded-full bg-white animate-scroll-cue" />
                  </span>
                  <p className="text-[11px] uppercase tracking-[0.3em]">Scroll to continue</p>
                </div>
                <SeeAllWorkButton className="inline-flex md:hidden" />
              </div>
            </div>
          </div>

          {/* SLIDE 2: AI SHOWCASE — 3D HELIX, THEN 6 AI MODELS IN CENTER */}
          <div
            data-theme="dark"
            className="relative w-[100vw] h-full shrink-0 bg-transparent text-white overflow-hidden select-none font-[family-name:var(--font-familjen)]"
          >
            {/* LAYER 1: EDITORIAL TYPOGRAPHY ("AI" / "DEVELOPMENT") TRAVELING OUTSIDE TO OUTSIDE */}
            <div
              ref={editorialTextRef}
              className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-center items-center overflow-hidden will-change-transform select-none"
            >
              {/* Lines sit apart with a caption between them so the helix rarely covers a whole word */}
              <div className="w-full flex flex-col items-center justify-center gap-16 sm:gap-20 md:gap-28 lg:gap-32">
                {/* Line 1: AI - starts outside left, traverses across, exits outside right */}
                <div
                  ref={designLineRef}
                  className="w-full flex justify-center will-change-transform"
                >
                  <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-[7.5rem] xl:text-[9rem] font-medium tracking-tight text-white/90 leading-[0.9] uppercase whitespace-nowrap select-none">
                    AI
                  </h2>
                </div>

                {/* Line 2: DEVELOPMENT - starts outside right, traverses across, exits outside left */}
                <div
                  ref={motionLineRef}
                  className="w-full flex justify-center will-change-transform"
                >
                  <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-[7.5rem] xl:text-[9rem] font-medium tracking-tight text-white/90 leading-[0.9] uppercase whitespace-nowrap select-none">
                    DEVELOPMENT
                  </h2>
                </div>
              </div>

              {/* Centre caption between the two lines */}
              <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-max max-w-[80vw] text-center font-mono text-[11px] sm:text-xs uppercase tracking-widest leading-relaxed text-neutral-300">
                Building intelligent products
                <br />
                with custom AI models.
              </p>

              {/* Bottom-left context line */}
              <p className="absolute bottom-8 left-6 md:left-12 max-w-[260px] text-sm md:text-base leading-snug text-neutral-400">
                Vision, audio and language models we design, train and integrate into real websites and apps.
              </p>
            </div>

            {/* LAYER 2: 3D HELIX CURVED RIBBON WEBGL CANVAS CONTAINER */}
            <div
              ref={helixCanvasRef}
              className="absolute inset-0 z-20 w-full h-full pointer-events-none will-change-transform"
            />

            {/* LAYER 3: 6 AI MODELS CENTERED GRID (APPEARS WHEN HELIX CIRCLE IS COMPLETE) */}
            <div
              ref={gridContainerRef}
              className="absolute inset-0 z-30 w-full h-full flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 pointer-events-auto opacity-0 will-change-transform"
            >
              <div className="w-full max-w-[1440px] mx-auto flex flex-col items-center">
                {/* 3x2 Grid (2x3 on phones so all six fit one screen): AI models we have built and integrated */}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 md:gap-6 w-full">
                  {aiModels.map((model, idx) => {
                    const Icon = aiIconFor(model);
                    return (
                      <TransitionLink
                        key={model.id}
                        ref={(el) => {
                          if (el) gridCardRefs.current[idx] = el;
                        }}
                        href="/contact"
                        className="group relative block w-full aspect-[4/3] sm:aspect-[16/10] rounded-md overflow-hidden shadow-lg bg-neutral-900 transition-shadow duration-500 hover:shadow-2xl hover:-translate-y-1 will-change-transform"
                      >
                        <img
                          src={model.image}
                          alt={model.title}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                        {/* Task chip, Hugging Face style */}
                        <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 backdrop-blur-md px-2 py-0.5 sm:px-2.5 sm:py-1 text-white pointer-events-none">
                          <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span className="font-mono text-[10px] uppercase tracking-wider">{model.modality}</span>
                        </div>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3.5 sm:left-4 sm:right-4 text-white pointer-events-none">
                          <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-white/70 block truncate">
                            {model.task}
                          </span>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <h4 className="text-sm sm:text-base md:text-lg font-medium tracking-tight text-white leading-tight">
                              {model.title}
                            </h4>
                            <span className="font-mono text-[10px] text-white/50 tracking-wider uppercase hidden sm:inline-block">
                              AI · {model.id}
                            </span>
                          </div>
                        </div>
                      </TransitionLink>
                    );
                  })}
                </div>

                {/* UNDERLINED ACTION BUTTON WITH ARROW & HOVER EFFECT */}
                <div ref={gridButtonRef} className="mt-6 sm:mt-8 md:mt-10 will-change-transform">
                  <TransitionLink
                    href="/contact"
                    onMouseEnter={() => setIsBtnHovered(true)}
                    onMouseLeave={() => setIsBtnHovered(false)}
                    className="group inline-flex items-center gap-2 border-b border-white/30 hover:border-white pb-1 transition-all duration-300 no-underline text-white text-sm sm:text-base uppercase tracking-widest font-normal cursor-pointer select-none"
                  >
                    <FocusInContractText isHovered={isBtnHovered} as="span" duration={0.4}>
                      BUILD YOUR AI MODEL WITH US
                    </FocusInContractText>
                    <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-white" />
                  </TransitionLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// SEE ALL OUR WORK: white fill sweeps in from the left, arrow flies out top-right
function SeeAllWorkButton({ className = "" }: { className?: string }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <TransitionLink
      href="/work"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group relative shrink-0 items-center gap-4 overflow-hidden rounded-full border border-white/30 bg-white/[0.04] py-1.5 pl-6 pr-1.5 text-xs sm:text-sm uppercase tracking-widest text-white no-underline cursor-pointer select-none transition-[color,border-color,box-shadow] duration-500 hover:border-white hover:text-black hover:shadow-[0_12px_40px_rgba(255,255,255,0.18)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left scale-x-0 rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:scale-x-100"
      />
      <span className="relative z-10">
        <FocusInContractText isHovered={isHovered} as="span" duration={0.4}>
          SEE ALL OUR WORK
        </FocusInContractText>
      </span>
      <span className="relative z-10 flex h-9 w-9 md:h-10 md:w-10 items-center justify-center overflow-hidden rounded-full bg-white text-black transition-colors duration-500 group-hover:bg-black group-hover:text-white">
        <ArrowUpRight className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:translate-x-6 group-hover:-translate-y-6" />
        <ArrowUpRight className="absolute size-4 -translate-x-6 translate-y-6 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:translate-x-0 group-hover:translate-y-0" />
      </span>
    </TransitionLink>
  );
}
