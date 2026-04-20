import DOMPurify from "isomorphic-dompurify";

/** Strict allowlist for legal copy sourced from the API (stored XSS mitigation). */
const CONFIG = {
  ALLOWED_TAGS: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "a",
    "blockquote",
    "hr",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "span",
    "div",
    "sub",
    "sup",
    "small",
  ],
  ALLOWED_ATTR: ["href", "target", "rel", "class", "colspan", "rowspan", "scope"],
  ALLOW_DATA_ATTR: false,
};

export function sanitizeLegalHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, CONFIG);
}
