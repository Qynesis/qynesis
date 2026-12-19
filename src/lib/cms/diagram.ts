import type { DiagramNode, DiagramNodeSize } from "./types";

/**
 * Geometry of the linked-pictures canvas, shared by the admin editor and the
 * published article so both draw exactly the same thing. All values are canvas
 * units; the canvas is scaled to the width it is shown at.
 */

export const CANVAS_WIDTH = 1000;
export const NODE_WIDTHS: Record<DiagramNodeSize, number> = { s: 150, m: 220, l: 320 };
/** Room for up to two label lines under a picture */
const LABEL_HEIGHT = 46;
const TEXT_NODE_HEIGHT = 64;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function nodeBox(node: DiagramNode): Box {
  const w = NODE_WIDTHS[node.size];
  const h = node.src ? w / node.ratio + (node.label ? LABEL_HEIGHT : 0) : TEXT_NODE_HEIGHT;
  return { x: node.x, y: node.y, w, h };
}

/** The part of the canvas that is used, with some air around it. */
export function diagramBounds(nodes: DiagramNode[], pad = 28): Box {
  const boxes = nodes.map(nodeBox);
  const left = Math.min(...boxes.map((box) => box.x)) - pad;
  const top = Math.min(...boxes.map((box) => box.y)) - pad;
  const right = Math.max(...boxes.map((box) => box.x + box.w)) + pad;
  const bottom = Math.max(...boxes.map((box) => box.y + box.h)) + pad;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** A smooth line from one box's edge to another's, leaving on the sides that face each other. */
export function edgePath(a: Box, b: Box): { d: string; mid: { x: number; y: number } } {
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const gapX = Math.abs(cb.x - ca.x) - (a.w + b.w) / 2;
  const gapY = Math.abs(cb.y - ca.y) - (a.h + b.h) / 2;
  const horizontal = gapX >= gapY;
  const sx = cb.x >= ca.x ? 1 : -1;
  const sy = cb.y >= ca.y ? 1 : -1;

  const from = horizontal ? { x: ca.x + (sx * a.w) / 2, y: ca.y } : { x: ca.x, y: ca.y + (sy * a.h) / 2 };
  const to = horizontal ? { x: cb.x - (sx * b.w) / 2, y: cb.y } : { x: cb.x, y: cb.y - (sy * b.h) / 2 };
  const reach = Math.max(18, (horizontal ? Math.abs(to.x - from.x) : Math.abs(to.y - from.y)) / 2);
  const c1 = horizontal ? { x: from.x + sx * reach, y: from.y } : { x: from.x, y: from.y + sy * reach };
  const c2 = horizontal ? { x: to.x - sx * reach, y: to.y } : { x: to.x, y: to.y - sy * reach };

  const n = (value: number) => Math.round(value * 10) / 10;
  return {
    d: `M${n(from.x)} ${n(from.y)} C${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(to.x)} ${n(to.y)}`,
    mid: { x: (from.x + 3 * c1.x + 3 * c2.x + to.x) / 8, y: (from.y + 3 * c1.y + 3 * c2.y + to.y) / 8 },
  };
}
