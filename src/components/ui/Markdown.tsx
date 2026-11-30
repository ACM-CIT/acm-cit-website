import ReactMarkdown, { defaultUrlTransform } from "react-markdown";

/**
 * Renders repository Markdown at build time. Raw HTML is dropped and react-markdown's
 * supported URL transform removes dangerous schemes while preserving safe relative URLs.
 */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-content">
      <ReactMarkdown skipHtml urlTransform={defaultUrlTransform}>
        {source}
      </ReactMarkdown>
    </div>
  );
}
