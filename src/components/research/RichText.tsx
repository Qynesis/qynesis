import { Fragment, type ReactNode } from "react";

/**
 * The small set of formatting the article editor offers: **bold**, *italic*,
 * `code`, [links](https://…) and "- " lists. Built as React elements, so
 * nothing typed in the admin panel can inject HTML.
 */

const INLINE = /\*\*(.+?)\*\*|\*(?!\s)(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_LINK = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;

function inline(value: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of value.matchAll(INLINE)) {
    if (match.index > last) parts.push(value.slice(last, match.index));
    const key = match.index;
    if (match[1]) {
      parts.push(
        <strong key={key} className="font-semibold text-neutral-950">
          {inline(match[1])}
        </strong>,
      );
    } else if (match[2]) {
      parts.push(<em key={key}>{inline(match[2])}</em>);
    } else if (match[3]) {
      parts.push(
        <code
          key={key}
          className="rounded bg-black/[0.07] px-1.5 py-0.5 font-[family-name:var(--font-geist-mono)] text-[0.88em]"
        >
          {match[3]}
        </code>,
      );
    } else if (SAFE_LINK.test(match[5])) {
      const external = /^https?:/i.test(match[5]);
      parts.push(
        <a
          key={key}
          href={match[5]}
          target={external ? "_blank" : undefined}
          rel={external ? "noreferrer" : undefined}
          className="text-neutral-950 underline decoration-neutral-950/35 underline-offset-4 transition-colors hover:decoration-neutral-950"
        >
          {match[4]}
        </a>,
      );
    } else {
      parts.push(match[4]);
    }
    last = match.index + match[0].length;
  }
  if (last < value.length) parts.push(value.slice(last));
  return parts;
}

const BULLET = /^\s*[-•]\s+/;

export default function RichText({ text }: { text: string }) {
  const paragraphs = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.split("\n").filter((line) => line.trim()))
    .filter((rows) => rows.length);

  return (
    <div className="space-y-5 text-[1.0625rem] leading-[1.7] text-neutral-800 md:text-lg md:leading-[1.7]">
      {paragraphs.map((rows, index) =>
        rows.every((row) => BULLET.test(row)) ? (
          <ul key={index} className="space-y-2.5">
            {rows.map((row, i) => (
              <li key={i} className="grid grid-cols-[1.75rem_1fr]">
                <span aria-hidden="true" className="mt-[0.82em] h-px w-3.5 bg-neutral-950/50" />
                <span>{inline(row.replace(BULLET, ""))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index} className="text-[length:inherit] font-normal leading-[inherit]">
            {rows.map((row, i) => (
              <Fragment key={i}>
                {i > 0 ? <br /> : null}
                {inline(row)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
