import DOMPurify from "isomorphic-dompurify";

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "strong", "em", "u", "s",
      "ul", "ol", "li",
      "a", "img",
      "blockquote", "pre", "code",
      "hr", "div", "span",
    ],
    ALLOWED_ATTR: ["href", "src", "alt", "title", "class", "target", "rel"],
  });
}

export function getPlainTextFromHtml(html: string): string {
  const clean = sanitizeHtml(html);
  return clean.replace(/<[^>]+>/g, "").trim();
}
