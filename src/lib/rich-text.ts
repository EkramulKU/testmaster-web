const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "div",
  "span",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "sub",
  "sup",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "font",
  "hr",
]);

const ALLOWED_STYLES = new Set([
  "color",
  "background-color",
  "text-align",
  "font-size",
  "font-weight",
  "font-style",
  "text-decoration",
  "line-height",
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeStyle(rawStyle: string): string {
  const safeParts: string[] = [];
  for (const part of rawStyle.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (!ALLOWED_STYLES.has(prop)) continue;
    // Block url(), expression(), javascript:, or quotes
    if (/url\s*\(|expression\s*\(|javascript:|data:|["'<>]/i.test(val)) continue;
    if (val) safeParts.push(`${prop}: ${val}`);
  }
  return safeParts.join("; ");
}

function sanitizeHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (!trimmed) return "";
  if (/^(https?:|mailto:|tel:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

/**
 * Sanitizes rich text HTML produced by the admin MS Word-style editor.
 * If input looks like plain text (no HTML tags), preserves line breaks as <br>.
 */
export function sanitizeRichTextHtml(input: string): string {
  if (!input) return "";

  const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(input);
  if (!hasHtmlTags) {
    return escapeHtml(input).replace(/\r?\n/g, "<br>");
  }

  // Strip dangerous container tags and their contents first
  let html = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|button)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|button)[^>]*\/?>/gi, "");

  // Filter tags & attributes
  html = html.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (match, slash: string, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (slash) return `</${tag}>`;
    if (tag === "br" || tag === "hr") return `<${tag}>`;

    const attrs: string[] = [];
    const attrRegex = /([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
    let m: RegExpExecArray | null;
    while ((m = attrRegex.exec(rawAttrs)) !== null) {
      const name = m[1].toLowerCase();
      const value = (m[2] ?? m[3] ?? m[4] ?? "").trim();

      if (name === "style") {
        const safe = sanitizeStyle(value);
        if (safe) attrs.push(`style="${safe}"`);
      } else if (tag === "a" && name === "href") {
        const safeHref = sanitizeHref(value);
        if (safeHref) {
          attrs.push(`href="${escapeHtml(safeHref)}"`);
          attrs.push('target="_blank"');
          attrs.push('rel="noopener noreferrer"');
        }
      } else if (tag === "font" && name === "color") {
        if (/^#[0-9a-f]{3,8}$|^[a-z]{3,20}$|^rgb\([\d\s,]+\)$/i.test(value)) {
          attrs.push(`color="${escapeHtml(value)}"`);
        }
      } else if (tag === "font" && name === "size") {
        if (/^[1-7]$/.test(value)) {
          attrs.push(`size="${value}"`);
        }
      }
    }

    return attrs.length > 0 ? `<${tag} ${attrs.join(" ")}>` : `<${tag}>`;
  });

  return html;
}
