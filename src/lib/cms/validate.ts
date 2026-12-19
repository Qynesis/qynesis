import type {
  DiagramArrow,
  DiagramEdge,
  DiagramNode,
  DiagramNodeSize,
  ResearchBlock,
  ResearchImage,
} from "./types";
import { CANVAS_WIDTH, NODE_WIDTHS } from "./diagram";

/** Checks for everything the admin forms send. Nothing is trusted as posted. */

export const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** An uploaded picture (/media/…) or an https address; empty is allowed. Null when invalid. */
export function imageRef(value: unknown): string | null {
  const ref = text(value, 600);
  if (!ref) return "";
  if (/^\/media\/[a-f0-9-]{36}\.(webp|jpg|png|avif|gif)$/.test(ref)) return ref;
  try {
    return new URL(ref).protocol === "https:" ? ref : null;
  } catch {
    return null;
  }
}

/** A page on this site (/work) or an https address. Null when invalid. */
export function linkRef(value: unknown, fallback = "/work"): string | null {
  const ref = text(value, 600);
  if (!ref) return fallback;
  if (/^\/(?!\/)[\w\-./#?=&%]*$/.test(ref)) return ref;
  try {
    return new URL(ref).protocol === "https:" ? ref : null;
  } catch {
    return null;
  }
}

export const lines = (value: unknown, maxLines: number, maxLength: number) =>
  text(value, maxLines * (maxLength + 2))
    .split(/\r?\n/)
    .map((line) => line.trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, maxLines);

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

const number = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** Width / height of a picture, within sane limits */
export const ratioOf = (value: unknown) => number(value, 0.2, 6, 1.6);

const list = (value: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object").slice(0, max)
    : [];

const idOf = (value: unknown) => (typeof value === "string" && /^[\w-]{1,64}$/.test(value) ? value : null);

function parseImages(value: unknown): ResearchImage[] {
  return list(value, 12).flatMap((entry) => {
    const src = imageRef(entry.src);
    return src ? [{ src, caption: text(entry.caption, 240), ratio: ratioOf(entry.ratio) }] : [];
  });
}

function parseDiagram(nodesValue: unknown, edgesValue: unknown): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
  const ids = new Set<string>();
  const nodes = list(nodesValue, 24).flatMap((entry): DiagramNode[] => {
    const id = idOf(entry.id);
    const src = imageRef(entry.src) ?? "";
    const label = text(entry.label, 90);
    if (!id || ids.has(id) || (!src && !label)) return [];
    ids.add(id);
    const size = (["s", "m", "l"].includes(entry.size as string) ? entry.size : "m") as DiagramNodeSize;
    return [
      {
        id,
        src,
        label,
        size,
        ratio: ratioOf(entry.ratio),
        x: Math.round(number(entry.x, 0, CANVAS_WIDTH - NODE_WIDTHS[size], 0)),
        y: Math.round(number(entry.y, 0, 4000, 0)),
      },
    ];
  });

  const pairs = new Set<string>();
  const edges = list(edgesValue, 80).flatMap((entry): DiagramEdge[] => {
    const id = idOf(entry.id);
    const from = idOf(entry.from);
    const to = idOf(entry.to);
    if (!id || !from || !to || from === to || !ids.has(from) || !ids.has(to)) return [];
    const pair = [from, to].sort().join("|");
    if (pairs.has(pair)) return [];
    pairs.add(pair);
    const arrow = (["end", "both", "none"].includes(entry.arrow as string) ? entry.arrow : "end") as DiagramArrow;
    return [{ id, from, to, label: text(entry.label, 40), arrow }];
  });
  return { nodes, edges };
}

/** The article body as posted by the editor (JSON). Empty blocks are dropped; null when unreadable. */
export function parseBlocks(json: unknown): ResearchBlock[] | null {
  if (typeof json !== "string" || json.length > 600_000) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(raw)) return null;

  const seen = new Set<string>();
  return list(raw, 80).flatMap((entry): ResearchBlock[] => {
    const id = idOf(entry.id);
    if (!id || seen.has(id)) return [];
    seen.add(id);
    switch (entry.type) {
      case "heading": {
        const value = text(entry.text, 160);
        return value ? [{ id, type: "heading", text: value }] : [];
      }
      case "text": {
        const value = text(entry.text, 20_000);
        return value ? [{ id, type: "text", text: value }] : [];
      }
      case "images": {
        const images = parseImages(entry.images);
        const columns = ([1, 2, 3].includes(entry.columns as number) ? entry.columns : 1) as 1 | 2 | 3;
        return images.length ? [{ id, type: "images", images, columns }] : [];
      }
      case "diagram": {
        const { nodes, edges } = parseDiagram(entry.nodes, entry.edges);
        return nodes.length ? [{ id, type: "diagram", nodes, edges, caption: text(entry.caption, 240) }] : [];
      }
      case "quote": {
        const value = text(entry.text, 600);
        return value ? [{ id, type: "quote", text: value, by: text(entry.by, 120) }] : [];
      }
      case "stats": {
        const items = list(entry.items, 8)
          .map((item) => ({ value: text(item.value, 20), label: text(item.label, 80) }))
          .filter((item) => item.value);
        return items.length ? [{ id, type: "stats", items }] : [];
      }
      default:
        return [];
    }
  });
}
