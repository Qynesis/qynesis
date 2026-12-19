"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { CANVAS_WIDTH, NODE_WIDTHS, edgePath, nodeBox } from "@/lib/cms/diagram";
import type { DiagramArrow, DiagramEdge, DiagramNode, DiagramNodeSize } from "@/lib/cms/types";

import { PicturePicker } from "./picture-picker";
import { Field, TrashIcon, buttonGhost, buttonIcon, fieldClass } from "./ui";

const MAX_NODES = 24;
const newId = () => crypto.randomUUID().slice(0, 8);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Selection = { kind: "node" | "edge"; id: string } | null;
/** A line being drawn: dragged from a picture's dot, or waiting for a click on the second picture */
type Linking = { from: string; startX: number; startY: number; x: number; y: number; waiting: boolean } | null;

/**
 * Canvas for linked pictures: drag pictures around, drag from a picture's dot to
 * another picture to draw a line. Geometry comes from lib/cms/diagram, the same
 * code the published article uses.
 */
export function DiagramEditor({
  nodes,
  edges,
  onChange,
}: {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  onChange: (next: { nodes?: DiagramNode[]; edges?: DiagramEdge[] }) => void;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  // The click that finishes a line also focuses the picture; that must not select it
  const keepSelectionRef = useRef(false);
  const markerId = useId();
  const [selected, setSelected] = useState<Selection>(null);
  const [linking, setLinking] = useState<Linking>(null);

  const boxes = new Map(nodes.map((node) => [node.id, nodeBox(node)]));
  const bottom = Math.max(0, ...[...boxes.values()].map((box) => box.y + box.h));
  const height = Math.max(420, bottom + 110);
  const unit = (value: number) => `calc(var(--u) * ${Math.round(value * 10) / 10})`;

  const node = selected?.kind === "node" ? nodes.find((entry) => entry.id === selected.id) : undefined;
  const edge = selected?.kind === "edge" ? edges.find((entry) => entry.id === selected.id) : undefined;
  const nameOf = (id: string) => {
    const index = nodes.findIndex((entry) => entry.id === id);
    return nodes[index]?.label || `Picture ${index + 1}`;
  };

  const waiting = linking?.waiting ?? false;
  useEffect(() => {
    if (!waiting) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setLinking(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [waiting]);

  const toCanvas = (event: ReactPointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = CANVAS_WIDTH / rect.width;
    return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
  };
  const nodeAt = (point: { x: number; y: number }) =>
    [...nodes].reverse().find((entry) => {
      const box = boxes.get(entry.id)!;
      return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
    });

  const patchNode = (id: string, patch: Partial<DiagramNode>) =>
    onChange({
      nodes: nodes.map((entry) => {
        if (entry.id !== id) return entry;
        const next = { ...entry, ...patch };
        return {
          ...next,
          x: Math.round(clamp(next.x, 0, CANVAS_WIDTH - NODE_WIDTHS[next.size])),
          y: Math.round(clamp(next.y, 0, 3600)),
        };
      }),
    });
  const patchEdge = (id: string, patch: Partial<DiagramEdge>) =>
    onChange({ edges: edges.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) });
  const removeEdge = (id: string) => {
    onChange({ edges: edges.filter((entry) => entry.id !== id) });
    if (selected?.id === id) setSelected(null);
  };
  const removeNode = (id: string) => {
    onChange({
      nodes: nodes.filter((entry) => entry.id !== id),
      edges: edges.filter((entry) => entry.from !== id && entry.to !== id),
    });
    setSelected(null);
    setLinking(null);
  };

  const link = (from: string, to: string) => {
    setLinking(null);
    keepSelectionRef.current = true;
    window.setTimeout(() => (keepSelectionRef.current = false), 80);
    if (from === to) return;
    const existing = edges.find(
      (entry) => (entry.from === from && entry.to === to) || (entry.from === to && entry.to === from),
    );
    if (existing) return setSelected({ kind: "edge", id: existing.id });
    const created: DiagramEdge = { id: newId(), from, to, label: "", arrow: "end" };
    onChange({ edges: [...edges, created] });
    setSelected({ kind: "edge", id: created.id });
  };

  /** New pictures go into a free row under everything else, three per row with room for lines between them */
  const add = (entries: { src: string; ratio: number; label: string }[]) => {
    const free = entries.slice(0, MAX_NODES - nodes.length);
    if (!free.length) return;
    let rowTop = nodes.length ? bottom + 40 : 30;
    const created: DiagramNode[] = [];
    for (let start = 0; start < free.length; start += 3) {
      const row = free.slice(start, start + 3).map((entry, column): DiagramNode => ({
        ...entry,
        id: newId(),
        size: "m",
        x: 30 + column * 360,
        y: Math.round(rowTop),
      }));
      created.push(...row);
      rowTop = Math.max(...row.map((entry) => nodeBox(entry).y + nodeBox(entry).h)) + 40;
    }
    onChange({ nodes: [...nodes, ...created] });
    setSelected({ kind: "node", id: created[created.length - 1].id });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <PicturePicker label="Add pictures" multiple onPicked={(pictures) => add(pictures.map((p) => ({ ...p, label: "" })))} />
        <button type="button" className={buttonGhost} onClick={() => add([{ src: "", ratio: 1, label: "Text box" }])}>
          Add text box
        </button>
        <p className="text-sm text-neutral-950/55" role="status">
          {linking?.waiting
            ? "Now click the picture to link to. Esc cancels."
            : nodes.length
              ? "Drag to move. Drag from the round dot to another picture to link them."
              : "Add at least two pictures, then link them."}
        </p>
      </div>

      <div
        ref={canvasRef}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) {
            setSelected(null);
            setLinking(null);
          }
        }}
        className="relative w-full select-none overflow-hidden rounded-xl border border-neutral-950/15 bg-[#EAE9E5] bg-[radial-gradient(rgba(0,0,0,0.14)_1px,transparent_1px)] [background-size:20px_20px] [container-type:inline-size]"
        style={{ aspectRatio: CANVAS_WIDTH / height }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{ "--u": `calc(100cqw / ${CANVAS_WIDTH})` } as CSSProperties}
        >
          <svg viewBox={`0 0 ${CANVAS_WIDTH} ${height}`} className="absolute inset-0 h-full w-full" fill="none">
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="12"
                markerHeight="12"
                markerUnits="userSpaceOnUse"
                orient="auto-start-reverse"
              >
                <path d="M0 0.8 10 5 0 9.2Z" fill="#141414" />
              </marker>
            </defs>
            {edges.map((entry) => {
              const from = boxes.get(entry.from);
              const to = boxes.get(entry.to);
              if (!from || !to) return null;
              const { d } = edgePath(from, to);
              return (
                <g key={entry.id}>
                  <path
                    d={d}
                    stroke={edge?.id === entry.id ? "#2563eb" : "#141414"}
                    strokeWidth={edge?.id === entry.id ? 3 : 1.8}
                    markerEnd={entry.arrow === "none" ? undefined : `url(#${markerId})`}
                    markerStart={entry.arrow === "both" ? `url(#${markerId})` : undefined}
                  />
                  <path
                    d={d}
                    stroke="transparent"
                    strokeWidth="22"
                    className="cursor-pointer"
                    style={{ pointerEvents: "stroke" }}
                    onPointerDown={() => setSelected({ kind: "edge", id: entry.id })}
                  />
                </g>
              );
            })}
            {linking && !linking.waiting && boxes.get(linking.from) ? (
              <path
                d={edgePath(boxes.get(linking.from)!, { x: linking.x, y: linking.y, w: 1, h: 1 }).d}
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeDasharray="7 6"
              />
            ) : null}
          </svg>

          {nodes.map((entry) => {
            const box = boxes.get(entry.id)!;
            const isSelected = node?.id === entry.id;
            return (
              <div
                key={entry.id}
                tabIndex={0}
                role="group"
                aria-label={`${nameOf(entry.id)}. Arrow keys move it.`}
                onFocus={() => {
                  if (!keepSelectionRef.current) setSelected({ kind: "node", id: entry.id });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && linking?.waiting) return link(linking.from, entry.id);
                  const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
                  if (!step || event.target !== event.currentTarget) return;
                  event.preventDefault();
                  patchNode(entry.id, { x: entry.x + step[0], y: entry.y + step[1] });
                }}
                onPointerDown={(event) => {
                  if (linking?.waiting) return link(linking.from, entry.id);
                  const point = toCanvas(event);
                  dragRef.current = { id: entry.id, dx: point.x - entry.x, dy: point.y - entry.y };
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setSelected({ kind: "node", id: entry.id });
                }}
                onPointerMove={(event) => {
                  const drag = dragRef.current;
                  if (!drag || drag.id !== entry.id) return;
                  const point = toCanvas(event);
                  patchNode(entry.id, { x: point.x - drag.dx, y: point.y - drag.dy });
                }}
                onPointerUp={() => (dragRef.current = null)}
                onPointerCancel={() => (dragRef.current = null)}
                className={`pointer-events-auto absolute touch-none rounded-lg outline-none ${
                  linking?.waiting ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
                } ${isSelected ? "ring-2 ring-blue-600 ring-offset-2 ring-offset-[#EAE9E5]" : ""}`}
                style={{ left: unit(box.x), top: unit(box.y), width: unit(box.w), height: unit(box.h) }}
              >
                {entry.src ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.src}
                      alt=""
                      draggable={false}
                      className="w-full rounded-lg bg-black/10 object-cover"
                      style={{ aspectRatio: entry.ratio }}
                    />
                    {entry.label ? (
                      <span
                        className="line-clamp-2 block font-medium leading-tight text-neutral-900"
                        style={{ fontSize: unit(15), marginTop: unit(8) }}
                      >
                        {entry.label}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span
                    className="grid h-full w-full place-items-center rounded-lg bg-[#0b0b0b] text-center font-medium leading-tight text-white"
                    style={{ fontSize: unit(16), padding: unit(8) }}
                  >
                    {entry.label}
                  </span>
                )}

                <button
                  type="button"
                  aria-label={`Link ${nameOf(entry.id)} to another picture`}
                  title="Drag to another picture, or click and then click the other picture"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    if (linking?.waiting) return link(linking.from, entry.id);
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const point = toCanvas(event);
                    setLinking({ from: entry.id, startX: point.x, startY: point.y, ...point, waiting: false });
                  }}
                  onPointerMove={(event) => {
                    if (linking && !linking.waiting) setLinking({ ...linking, ...toCanvas(event) });
                  }}
                  onPointerUp={(event) => {
                    if (!linking || linking.waiting) return;
                    const point = toCanvas(event);
                    const target = nodeAt(point);
                    if (target && target.id !== entry.id) link(entry.id, target.id);
                    else if (Math.hypot(point.x - linking.startX, point.y - linking.startY) < 15) {
                      // A click rather than a drag: the next picture clicked gets the line
                      setLinking({ ...linking, waiting: true });
                    } else setLinking(null);
                  }}
                  onPointerCancel={() => setLinking(null)}
                  onClick={(event) => {
                    // Keyboard activation has no pointer events before it
                    if (event.detail === 0) setLinking({ from: entry.id, startX: 0, startY: 0, x: 0, y: 0, waiting: true });
                  }}
                  className="absolute -right-2.5 top-1/2 size-5 -translate-y-1/2 cursor-crosshair touch-none rounded-full border-2 border-white bg-blue-600 shadow transition-transform hover:scale-125"
                />
              </div>
            );
          })}

          {edges.map((entry) => {
            const from = boxes.get(entry.from);
            const to = boxes.get(entry.to);
            if (!entry.label || !from || !to) return null;
            const { mid } = edgePath(from, to);
            return (
              <span
                key={entry.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#EAE9E5] text-neutral-700"
                style={{ left: unit(mid.x), top: unit(mid.y), fontSize: unit(14), padding: `${unit(3)} ${unit(9)}` }}
              >
                {entry.label}
              </span>
            );
          })}
        </div>
      </div>

      {node ? (
        <div className="space-y-4 rounded-xl border border-neutral-950/10 bg-neutral-950/[0.025] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">Selected: {nameOf(node.id)}</p>
            <button
              type="button"
              onClick={() => removeNode(node.id)}
              className="h-10 cursor-pointer rounded-lg bg-transparent px-3 text-sm font-semibold text-red-700/80 hover:text-red-700"
            >
              Remove from canvas
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <Field label={node.src ? "Text under the picture" : "Text in the box"}>
              <input
                value={node.label}
                maxLength={90}
                onChange={(event) => patchNode(node.id, { label: event.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Size">
              <select
                value={node.size}
                onChange={(event) => patchNode(node.id, { size: event.target.value as DiagramNodeSize })}
                className={fieldClass}
              >
                <option value="s">Small</option>
                <option value="m">Medium</option>
                <option value="l">Large</option>
              </select>
            </Field>
            <PicturePicker
              label={node.src ? "Replace picture" : "Add picture"}
              onPicked={([picture]) => patchNode(node.id, picture)}
            />
          </div>
          {edges.some((entry) => entry.from === node.id || entry.to === node.id) ? (
            <ul className="flex flex-wrap gap-2 text-sm">
              {edges
                .filter((entry) => entry.from === node.id || entry.to === node.id)
                .map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setSelected({ kind: "edge", id: entry.id })}
                      className="h-9 cursor-pointer rounded-lg border border-neutral-950/15 bg-white px-3 hover:border-neutral-950/40"
                    >
                      Line to {nameOf(entry.from === node.id ? entry.to : entry.from)}
                    </button>
                  </li>
                ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {edge ? (
        <div className="grid gap-4 rounded-xl border border-neutral-950/10 bg-neutral-950/[0.025] p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <Field label={`Text on the line from ${nameOf(edge.from)} to ${nameOf(edge.to)}`}>
            <input
              value={edge.label}
              maxLength={40}
              placeholder="Optional"
              onChange={(event) => patchEdge(edge.id, { label: event.target.value })}
              className={fieldClass}
            />
          </Field>
          <Field label="Arrow">
            <select
              value={edge.arrow}
              onChange={(event) => patchEdge(edge.id, { arrow: event.target.value as DiagramArrow })}
              className={fieldClass}
            >
              <option value="end">One way</option>
              <option value="both">Both ways</option>
              <option value="none">No arrow</option>
            </select>
          </Field>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => patchEdge(edge.id, { from: edge.to, to: edge.from })}
              className={buttonGhost}
            >
              Reverse
            </button>
            <button
              type="button"
              onClick={() => removeEdge(edge.id)}
              aria-label="Remove this line"
              className={`${buttonIcon} size-10 hover:border-red-600 hover:text-red-700`}
            >
              <TrashIcon />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
