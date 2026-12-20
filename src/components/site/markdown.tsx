import Markdown, { type Components } from "react-markdown";

/**
 * Renders guide articles written in Markdown. Raw HTML is dropped (skipHtml) and only
 * the elements below are allowed, so pasted code can't run on the site. Headings in
 * the article start at level 2 (the page title is the level 1 heading).
 */
const allowedElements = [
  "p", "h2", "h3", "h4", "ul", "ol", "li", "a", "strong", "em", "blockquote", "hr", "br", "code", "pre", "del",
];

const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  a: ({ href, children }) => {
    const external = href ? /^https?:\/\//.test(href) : false;
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  },
};

export function MarkdownArticle({ children, className }: { children: string; className?: string }) {
  return (
    <div className={["pk-prose", className].filter(Boolean).join(" ")}>
      <Markdown
        skipHtml
        allowedElements={[...allowedElements, "h1"]}
        unwrapDisallowed
        components={components}
      >
        {children}
      </Markdown>
    </div>
  );
}
