import { Fragment, type ReactNode } from "react";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

type Block = { kind: "p" | "ul" | "ol"; lines: string[] };

export function RichText({ text }: { text: string }) {
  const blocks: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const kind = bullet ? "ul" : numbered ? "ol" : "p";
    const content = bullet?.[1] ?? numbered?.[1] ?? line;
    const previous = blocks.at(-1);
    if (kind !== "p" && previous?.kind === kind) previous.lines.push(content);
    else blocks.push({ kind, lines: [content] });
  }

  return (
    <div className="space-y-2">
      {blocks.map((block, index) => {
        if (block.kind === "p") {
          return <p key={index}>{inline(block.lines[0])}</p>;
        }
        const List = block.kind;
        return (
          <List
            key={index}
            className={`space-y-1 pl-5 ${block.kind === "ul" ? "list-disc" : "list-decimal"}`}
          >
            {block.lines.map((line, item) => (
              <li key={item}>{inline(line)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
