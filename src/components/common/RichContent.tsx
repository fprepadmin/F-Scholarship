import React from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

interface RichContentProps {
  content: string;
  className?: string;
  inline?: boolean;
}

/**
 * Normalizes \( ... \) and \[ ... \] delimiters to $ ... $ and $$ ... $$
 * so KaTeX renders consistently regardless of which LaTeX delimiter style is used.
 */
function normalizeMathDelimiters(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => `\n$$\n${inner.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => `$${inner}$`);
}

export const RichContent: React.FC<RichContentProps> = ({
  content,
  className = '',
  inline = false,
}) => {
  const normalized = normalizeMathDelimiters(content);

  if (inline) {
    return (
      <span className={`rich-content-inline ${className}`}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            p: ({ children }) => <span>{children}</span>,
          }}
        >
          {normalized}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className={`rich-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-[#DCE5F0]">
              <table className="w-full border-collapse text-left text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#F6F9FC] text-[#0E1E36] border-b border-[#DCE5F0]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-bold border-r last:border-r-0 border-[#DCE5F0]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2 border-t border-r last:border-r-0 border-[#EEF3F8]">
              {children}
            </td>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-2.5 rounded-r-xl border-l-4 border-[#0057B8] bg-[#F3F8FE] px-4 py-2.5 text-slate-700 italic">
              {children}
            </blockquote>
          ),
          ul: ({ children }) => <ul className="my-1.5 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-1.5 list-decimal space-y-1 pl-5">{children}</ol>,
          p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
};
