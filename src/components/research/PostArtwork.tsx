/** Random-looking but always the same for the same post: a centre and a point per tag. */
function constellation(seed: string, spokes: number) {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    return hash / 2 ** 32;
  };
  const round = (value: number) => Math.round(value * 10) / 10;
  const cx = round(130 + next() * 60);
  const cy = round(85 + next() * 30);
  const turn = next() * Math.PI * 2;
  const count = Math.max(3, spokes);
  const points = Array.from({ length: count }, (_, index) => {
    const angle = turn + (index / count) * Math.PI * 2 + (next() - 0.5) * 0.7;
    const reach = 45 + next() * 60;
    return {
      x: round(cx + Math.cos(angle) * reach * 1.45),
      y: round(cy + Math.sin(angle) * reach * 0.8),
      r: 2.5 + (index % 3),
    };
  });
  return { cx, cy, points };
}

/** Artwork for a post without a cover */
function Constellation({ seed, spokes }: { seed: string; spokes: number }) {
  const { cx, cy, points } = constellation(seed, spokes);
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <rect width="320" height="200" fill="#0b0b0b" />
      <g stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8">
        {points.map((point, index) => (
          <line key={index} x1={cx} y1={cy} x2={point.x} y2={point.y} />
        ))}
      </g>
      {points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r={point.r} fill="#0b0b0b" stroke="#fff" strokeOpacity="0.7" />
      ))}
      <circle cx={cx} cy={cy} r="7" fill="#fff" />
    </svg>
  );
}

export default function PostArtwork({ id, image, tagCount }: { id: string; image: string; tagCount: number }) {
  if (!image) return <Constellation seed={id} spokes={tagCount} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
    />
  );
}
