import type { ReactNode } from "react";
import Link from "next/link";

type NoteLink = { id: string; title: string };

function renderInline(
  text: string,
  keyPrefix: string,
  noteLinks: Map<string, NoteLink>
): ReactNode[] {
  const pattern = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("[[")) {
      const title = token.slice(2, -2).trim();
      const linked = noteLinks.get(title.toLowerCase());
      parts.push(
        linked ? (
          <Link key={`${keyPrefix}-${index++}`} href={`/knowledge/view?id=${encodeURIComponent(linked.id)}`} className="font-medium text-primary underline-offset-2 hover:underline">
            {title}
          </Link>
        ) : (
          <span key={`${keyPrefix}-${index++}`} className="rounded bg-muted px-1 text-muted-foreground" title="Create a note with this title to activate the link">
            {title}
          </span>
        )
      );
      lastIndex = pattern.lastIndex;
      continue;
    }
    const content = token.slice(token.startsWith("**") || token.startsWith("__") ? 2 : 1, -(
      token.startsWith("**") || token.startsWith("__") ? 2 : 1
    ));
    const key = `${keyPrefix}-${index++}`;
    if (token.startsWith("**") || token.startsWith("__")) {
      parts.push(<strong key={key}>{content}</strong>);
    } else if (token.startsWith("`")) {
      parts.push(
        <code key={key} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">
          {content}
        </code>
      );
    } else {
      parts.push(<em key={key}>{content}</em>);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

export function NoteContent({
  content,
  noteLinks = new Map(),
}: {
  content: string;
  noteLinks?: Map<string, NoteLink>;
}) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const Heading = heading[1].length === 1 ? "h2" : heading[1].length === 2 ? "h3" : "h4";
      blocks.push(
        <Heading key={`heading-${index}`} className="font-semibold tracking-tight">
          {renderInline(heading[2], `heading-${index}`, noteLinks)}
        </Heading>
      );
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="border-l-2 border-primary/40 pl-4 text-muted-foreground"
        >
          {quoteLines.map((quoteLine, quoteIndex) => (
            <p key={quoteIndex}>{renderInline(quoteLine, `quote-${index}-${quoteIndex}`, noteLinks)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    const unordered = /^-\s+(.+)$/.exec(line);
    const ordered = /^\d+\.\s+(.+)$/.exec(line);
    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const items: string[] = [];
      while (index < lines.length) {
        const item = isOrdered
          ? /^\d+\.\s+(.+)$/.exec(lines[index])
          : /^-\s+(.+)$/.exec(lines[index]);
        if (!item) break;
        items.push(item[1]);
        index += 1;
      }
      const ListTag = isOrdered ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={`list-${index}`}
          className={isOrdered ? "list-decimal space-y-1 pl-6" : "list-disc space-y-1 pl-6"}
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `list-${index}-${itemIndex}`, noteLinks)}</li>
          ))}
        </ListTag>
      );
      continue;
    }

    blocks.push(
      <p key={`paragraph-${index}`}>
        {renderInline(line, `paragraph-${index}`, noteLinks)}
      </p>
    );
    index += 1;
  }

  return <div className="space-y-3">{blocks}</div>;
}
