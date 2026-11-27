import React from 'react';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightedReviewText({
  text,
  highlightedPhrases,
}: {
  text: string;
  highlightedPhrases: string[];
}) {
  if (!highlightedPhrases || highlightedPhrases.length === 0) {
    return <p className="text-sm text-[#242424] leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  // Sort longer phrases first so multi-word matches take precedence over single tokens
  const sorted = [...highlightedPhrases]
    .filter((p) => p.trim().length >= 2)
    .sort((a, b) => b.length - a.length);

  if (sorted.length === 0) {
    return <p className="text-sm text-[#242424] leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  const pattern = new RegExp(`(${sorted.map(escapeRegex).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <p className="text-sm text-[#242424] leading-relaxed whitespace-pre-wrap">
      {parts.map((part, idx) => {
        const isMatch = sorted.some((phrase) => phrase.toLowerCase() === part.toLowerCase());
        if (isMatch) {
          return (
            <mark
              key={idx}
              className="bg-[#E53935]/12 text-[#B71C1C] font-medium px-1 py-0.5 rounded"
            >
              {part}
            </mark>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </p>
  );
}
