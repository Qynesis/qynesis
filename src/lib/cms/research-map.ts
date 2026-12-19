import type { ResearchCard } from "./types";

/**
 * Lays out the research map: every post is a box, every tag a small label, and
 * a line joins a post to each of its tags, so posts about the same thing end up
 * near each other. Computed on the server; the same posts always give the same map.
 */

export interface MapNode {
  id: string;
  kind: "post" | "tag";
  label: string;
  slug?: string;
  /** Centre and size, in map units */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResearchMapLayout {
  width: number;
  height: number;
  nodes: MapNode[];
  links: { post: string; tag: string }[];
}

const MAX_POSTS = 12;
const MAX_TAGS = 16;

export function layoutResearchMap(
  posts: ResearchCard[],
  { width, maxHeight, postWidth }: { width: number; maxHeight: number; postWidth: number },
): ResearchMapLayout {
  // The smaller the map, the fewer posts fit without crowding
  const capacity = Math.max(3, Math.min(MAX_POSTS, Math.floor((width * maxHeight) / 52_000)));
  const shown = posts.slice(0, capacity);
  if (!shown.length) return { width, height: 0, nodes: [], links: [] };
  const uses = new Map<string, number>();
  for (const post of shown) for (const tag of post.tags) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  // Tags that join several posts matter most
  const tags = [...uses.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.min(MAX_TAGS, Math.round(capacity * 1.6)))
    .map(([tag]) => tag);

  // A short map while there are only a few posts, so it never looks empty
  const count = shown.length + tags.length;
  const height = Math.round(Math.min(maxHeight, Math.max(300, 150 + (count * 34 * 1280) / Math.max(640, width))));

  const nodes: MapNode[] = [
    ...shown.map((post): MapNode => ({
      id: `post:${post.id}`,
      kind: "post",
      label: post.title,
      slug: post.slug,
      x: 0,
      y: 0,
      w: postWidth,
      h: 74,
    })),
    ...tags.map((tag): MapNode => ({
      id: `tag:${tag}`,
      kind: "tag",
      label: tag,
      x: 0,
      y: 0,
      w: Math.min(190, 34 + tag.length * 8.2),
      h: 32,
    })),
  ];
  const links = shown.flatMap((post) =>
    post.tags.filter((tag) => tags.includes(tag)).map((tag) => ({ post: `post:${post.id}`, tag: `tag:${tag}` })),
  );

  // Force-directed layout (Fruchterman-Reingold): start on a sunflower spiral, let
  // links pull and everything else push apart, moving less and less. Horizontal
  // distances count for less, because the boxes are wide and so is the map.
  nodes.forEach((node, index) => {
    const angle = index * 2.39996;
    const radius = Math.sqrt((index + 0.5) / nodes.length) * 0.4;
    node.x = width * (0.5 + Math.cos(angle) * radius);
    node.y = height * (0.5 + Math.sin(angle) * radius);
  });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const stretch = Math.max(1, (width / height) * 0.8);
  const spacing = 0.62 * Math.sqrt(((width / stretch) * height) / Math.max(1, nodes.length));
  const steps = 500;

  for (let step = 0; step < steps; step++) {
    const moves = new Map(nodes.map((node) => [node.id, { x: 0, y: 0 }]));
    const apply = (a: MapNode, b: MapNode, force: (distance: number) => number) => {
      const dx = (b.x - a.x) / stretch;
      const dy = b.y - a.y || 0.01;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const strength = force(distance) / distance;
      const ma = moves.get(a.id)!;
      const mb = moves.get(b.id)!;
      ma.x += dx * strength;
      ma.y += dy * strength;
      mb.x -= dx * strength;
      mb.y -= dy * strength;
    };
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        apply(nodes[i], nodes[j], (distance) => -(spacing * spacing) / distance);
      }
    }
    for (const link of links) {
      apply(byId.get(link.post)!, byId.get(link.tag)!, (distance) => (distance * distance) / spacing);
    }

    const limit = 30 * (1 - step / steps) + 0.5;
    for (const node of nodes) {
      const move = moves.get(node.id)!;
      // A gentle pull to the middle keeps unconnected posts from drifting to the edge
      move.x += ((width / 2 - node.x) / stretch) * 0.55;
      move.y += (height / 2 - node.y) * 0.75;
      const length = Math.max(0.01, Math.hypot(move.x, move.y));
      const scale = Math.min(length, limit) / length;
      node.x += move.x * scale * stretch;
      node.y += move.y * scale;
    }
    separate(nodes, width, height);
  }
  for (let pass = 0; pass < 80; pass++) separate(nodes, width, height);

  // Cut off what is left empty above and below
  const top = Math.min(...nodes.map((node) => node.y - node.h / 2)) - 8;
  const bottom = Math.max(...nodes.map((node) => node.y + node.h / 2)) + 8;
  return {
    width,
    height: Math.round(bottom - top),
    links,
    nodes: nodes.map((node) => ({ ...node, x: Math.round(node.x), y: Math.round(node.y - top) })),
  };
}

/** Pushes overlapping boxes apart and keeps them all inside the map. */
function separate(nodes: MapNode[], width: number, height: number) {
  const air = 14;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const overlapX = (a.w + b.w) / 2 + air - Math.abs(a.x - b.x);
      const overlapY = (a.h + b.h) / 2 + air - Math.abs(a.y - b.y);
      if (overlapX <= 0 || overlapY <= 0) continue;
      // Two boxes that can't fit side by side have to go above each other
      if (overlapY <= overlapX || a.w + b.w + air + 16 > width) {
        const shift = (overlapY / 2) * (a.y <= b.y ? 1 : -1);
        a.y -= shift;
        b.y += shift;
      } else {
        const shift = (overlapX / 2) * (a.x <= b.x ? 1 : -1);
        a.x -= shift;
        b.x += shift;
      }
    }
  }
  for (const node of nodes) {
    node.x = Math.max(node.w / 2 + 8, Math.min(width - node.w / 2 - 8, node.x));
    node.y = Math.max(node.h / 2 + 8, Math.min(height - node.h / 2 - 8, node.y));
  }
}
