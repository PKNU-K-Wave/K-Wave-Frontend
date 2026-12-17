import Markdown from 'react-markdown';
import type { ChatCitation } from '../api/backend';
import { assistantMarkdown, safeChatUrl } from '../utils/chatMarkdown';

export function ChatAnswer({ text, citations }: { text: string; citations?: ChatCitation[] }) {
  const answer = assistantMarkdown(text, citations);
  return <div className="min-w-0 whitespace-normal [&>p+p]:mt-2">
    <Markdown
      skipHtml
      allowedElements={['p', 'strong', 'em', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'a', 'br']}
      unwrapDisallowed
      urlTransform={url => safeChatUrl(url) ?? ''}
      components={{
        p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
        strong: ({ children }) => <strong className="font-bold text-ink">{children}</strong>,
        em: ({ children }) => <em className="italic">{children}</em>,
        h1: ({ children }) => <p className="mb-1 mt-3 font-bold text-ink first:mt-0">{children}</p>,
        h2: ({ children }) => <p className="mb-1 mt-3 font-bold text-ink first:mt-0">{children}</p>,
        h3: ({ children }) => <p className="mb-1 mt-3 font-bold text-ink first:mt-0">{children}</p>,
        ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
        ol: ({ children, start }) => <ol start={start} className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
        li: ({ children }) => <li className="min-w-0 pl-0.5 [&>p+p]:mt-1">{children}</li>,
        a: ({ children, href }) => {
          const url = href ? safeChatUrl(href) : undefined;
          if (!url) return <span>{children}</span>;
          const source = answer.sources.get(url);
          return <a href={url} target="_blank" rel="noopener noreferrer" title={source} aria-label={source ? `Source: ${source}` : undefined} className="break-words font-bold text-sea underline underline-offset-2">{children}</a>;
        },
      }}
    >{answer.text}</Markdown>
  </div>;
}
