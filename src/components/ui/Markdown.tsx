import ReactMarkdown from "react-markdown";

/**
 * Renders trusted repository Markdown at build time.
 * Raw HTML in the source is dropped (skipHtml) and no dangerouslySetInnerHTML is used.
 */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-content">
      <ReactMarkdown skipHtml>{source}</ReactMarkdown>
    </div>
  );
}
