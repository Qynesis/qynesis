import type { CmsResearch } from "./types";

/** Suggestions for an article's type: the usual ones plus those already in use. */
export const researchKinds = (posts: CmsResearch[]) => [
  ...new Set(["Article", "Paper", "Experiment", "Model", "Benchmark", ...posts.map((post) => post.kind)]),
];
