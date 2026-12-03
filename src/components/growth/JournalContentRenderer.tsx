import type { ReactNode } from 'react';

interface JournalContentRendererProps {
  content: string;
  compact?: boolean;
}

function renderInlineFormatting(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function JournalContentRenderer({
  content,
  compact = false,
}: JournalContentRendererProps) {
  const rawLines = content.split('\n');
  const lines = compact ? rawLines.slice(0, 5) : rawLines;

  const blocks: ReactNode[] = [];
  let listBuffer: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="list-disc pl-5 space-y-1 text-sm text-[#29242A]/82 dark:text-[#F7F3EF]/85">
        {listBuffer.map((item, idx) => (
          <li key={`${keyPrefix}-${idx}`}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith('- ')) {
      listBuffer.push(trimmed.slice(2));
      return;
    }

    flushList(`ul-${idx}`);

    if (!trimmed) {
      if (!compact) {
        blocks.push(<div key={`sp-${idx}`} className="h-2" aria-hidden="true" />);
      }
      return;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3
          key={`h-${idx}`}
          className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] pt-1"
        >
          {renderInlineFormatting(trimmed.slice(3))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`q-${idx}`}
          className="border-l-2 border-[#783B4B] dark:border-[#F7F3EF]/50 pl-3.5 py-0.5 text-sm italic text-[#29242A]/78 dark:text-[#F7F3EF]/80"
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </blockquote>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed text-[#29242A]/82 dark:text-[#F7F3EF]/85">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('ul-end');

  return <div className="space-y-1.5">{blocks}</div>;
}
