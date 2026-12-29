import { Fragment } from 'react';
import { parseInlineFormatting } from '@/utils/note-format';

interface FormattedTextProps {
  text: string;
}

export function FormattedText({ text }: FormattedTextProps) {
  const tokens = parseInlineFormatting(text);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.kind === 'bold') {
          return (
            <strong key={idx} className="font-bold text-[var(--kala-text)]">
              {token.value}
            </strong>
          );
        }
        if (token.kind === 'italic') {
          return (
            <em key={idx} className="italic">
              {token.value}
            </em>
          );
        }
        return <Fragment key={idx}>{token.value}</Fragment>;
      })}
    </>
  );
}
