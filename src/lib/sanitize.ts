import { marked } from "marked";

const ALLOWED_TAGS = new Set([
  "a", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "code",
  "sup",
  "sub",
  "mark",
  "ul",
  "ol",
  "li",
  "label",
  "input",
  "div",
  "span",
  "blockquote",
  "hr",
]);

const VOID_TAGS = new Set(["br", "hr", "input", "col"]);

const SAFE_ALIGN = new Set(["left", "center", "right", "justify"]);
const SAFE_COLOR_RE =
  /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-z]{3,20})$/i;

function sanitizeStyle(raw: string): string {
  const safeDecls: string[] = [];
  for (const part of raw.split(";")) {
    const idx = part.indexOf(":");
    if (idx === -1) continue;
    const prop = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (prop === "text-align" && SAFE_ALIGN.has(val.toLowerCase())) {
      safeDecls.push(`text-align: ${val.toLowerCase()}`);
    } else if (prop === "background-color" && SAFE_COLOR_RE.test(val)) {
      safeDecls.push(`background-color: ${val}`);
    } else if (prop === "color" && SAFE_COLOR_RE.test(val)) {
      safeDecls.push(`color: ${val}`);
    }
  }
  return safeDecls.join("; ");
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Strips disallowed elements (script, style, img, iframe, svg, forms)
 * and unsafe attributes while preserving simplified Google Docs prose formatting.
 */
export function sanitizeEditorHtml(html: string): string {
  if (!html || typeof html !== "string") return "";

  // Drop dangerous blocks along with their contents
  let cleaned = html.replace(
    /<(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi,
    ""
  );
  // Normalize heading levels h4-h6 into h3 so typography stays crisp
  cleaned = cleaned.replace(/<(\/?)h[4-6](\b[^>]*)>/gi, "<$1h3$2>");
  // Remove standalone HTML comments
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, "");

  // Filter every tag token against the allowlist
  cleaned = cleaned.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>/g,
    (_match, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }
      if (slash) {
        return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
      }

      const attrs: string[] = [];
      const attrRe =
        /([a-zA-Z][a-zA-Z0-9-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
      let m: RegExpExecArray | null;
      while ((m = attrRe.exec(rawAttrs)) !== null) {
        const name = m[1].toLowerCase();
        const val = (m[2] ?? m[3] ?? m[4] ?? "").trim();

        if (name.startsWith("on")) continue;

        if (name === "style") {
          const safe = sanitizeStyle(val);
          if (safe) attrs.push(`style="${escapeAttr(safe)}"`);
        } else if (name === "data-type" && (val === "taskList" || val === "taskItem")) {
          attrs.push(`data-type="${val}"`);
        } else if (name === "data-checked" && (val === "true" || val === "false")) {
          attrs.push(`data-checked="${val}"`);
        } else if (name === "data-color" && SAFE_COLOR_RE.test(val)) {
          attrs.push(`data-color="${escapeAttr(val)}"`);
        } else if (tag === "a" && name === "href" && /^(https?:\/\/|mailto:)/i.test(val)) {
          attrs.push(`href="${escapeAttr(val.replace(/&amp;/gi, "&"))}"`, 'rel="noopener noreferrer"', 'target="_blank"');
        } else if ((tag === "td" || tag === "th") && ["colspan", "rowspan"].includes(name) && /^\d{1,2}$/.test(val) && Number(val) > 0) {
          attrs.push(`${name}="${Number(val)}"`);
        } else if (tag === "ol" && name === "start" && /^-?\d+$/.test(val) && Number.isSafeInteger(Number(val))) {
          attrs.push(`start="${Number(val)}"`);
        } else if (tag === "input" && name === "type" && val.toLowerCase() === "checkbox") {
          attrs.push('type="checkbox"');
        } else if (tag === "input" && name === "checked") {
          attrs.push('checked="checked"');
        }
      }

      if (tag === "input") {
        // Strictly restrict inputs to non-interactive checkboxes inside task lists
        if (!attrs.some((a) => a.startsWith("type="))) {
          return "";
        }
      }

      const attrStr = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
      return VOID_TAGS.has(tag) ? `<${tag}${attrStr} />` : `<${tag}${attrStr}>`;
    }
  );

  return cleaned.trim();
}

/**
 * Normalizes sanitized HTML so the ghost overlay DOM matches ProseMirror/TipTap's
 * exact block structure and line heights, and disables task-list checkboxes.
 */
export function prepareGhostHtml(html: string): string {
  let safe = sanitizeEditorHtml(html);
  if (!safe) return "";

  const blockTags = "p|h1|h2|h3|ul|ol|li|blockquote|hr|div|label|table|thead|tbody|tfoot|tr|th|td|colgroup|col";

  // Remove inter-block whitespace/newlines that ProseMirror strips on parse
  safe = safe.replace(
    new RegExp(`(<\\/?(?:${blockTags})(?:\\s[^>]*)?>)\\s+(?=<\\/?(?:${blockTags})(?:\\s|>|\\/))`, "gi"),
    "$1"
  );
  // Remove newlines immediately after <br /> so they never create double breaks
  safe = safe.replace(/(<br\s*\/?>)[ \t]*\r?\n[ \t]*/gi, "$1");
  // Remove leading/trailing literal newlines inside block elements
  safe = safe.replace(
    new RegExp(`(<(?:p|h1|h2|h3|li|blockquote)(?:\\s[^>]*)?>)\\r?\\n+`, "gi"),
    "$1"
  );
  safe = safe.replace(
    new RegExp(`\\r?\\n+(<\\/(?:p|h1|h2|h3|li|blockquote)>)`, "gi"),
    "$1"
  );

  // Wrap bare blockquote contents in <p> to mirror ProseMirror's blockquote schema
  safe = safe.replace(
    /<blockquote([^>]*)>([\s\S]*?)<\/blockquote>/gi,
    (_m, attrs: string, inner: string) => {
      const trimmed = inner.trim();
      if (!trimmed) return `<blockquote${attrs}><p><br /></p></blockquote>`;
      if (/^<(?:p|h1|h2|h3|ul|ol|blockquote|hr)\b/i.test(trimmed)) {
        return `<blockquote${attrs}>${trimmed}</blockquote>`;
      }
      return `<blockquote${attrs}><p>${trimmed}</p></blockquote>`;
    }
  );

  // Wrap bare regular leaf <li> contents in <p> to mirror ProseMirror's listItem schema
  safe = safe.replace(
    /<li(?![^>]*data-type="taskItem")([^>]*)>((?:(?!<\/?(?:li|ul|ol|p|h1|h2|h3|blockquote|div)\b)[\s\S])*)<\/li>/gi,
    (_m, attrs: string, inner: string) => {
      if (!inner) return `<li${attrs}><p><br /></p></li>`;
      return `<li${attrs}><p>${inner}</p></li>`;
    }
  );

  // ProseMirror adds a rendering-only break after a final hard break. HTML
  // serialization omits it, so the inert ghost must restore it to keep every
  // following block on the same baseline (including breaks inside inline marks).
  safe = safe.replace(
    /<(p|h1|h2|h3)(\b[^>]*)>([\s\S]*?)<\/\1>/gi,
    (match, tag: string, attrs: string, inner: string) =>
      /<br\s*\/?>\s*(?:<\/(?:strong|b|em|i|u|s|del|code|sup|sub|mark|span)>\s*)*$/i.test(inner)
        ? `<${tag}${attrs}>${inner}<br /></${tag}>`
        : match
  );

  // Insert <br /> into empty text blocks so blank lines match ProseMirror trailing breaks
  safe = safe.replace(
    /<(p|h1|h2|h3)([^>]*)><\/\1>/gi,
    "<$1$2><br /></$1>"
  );

  // Disable any task-list checkboxes inside the untouchable overlay
  safe = safe.replace(
    /<input([^>]*?)\/>/gi,
    '<input$1 disabled="disabled" tabindex="-1" />'
  );

  return safe;
}

export function extractPlainText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<\/(td|th)>/gi, "\t")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|h3|li|blockquote|div)>/gi, "\n")
    .replace(/<hr\s*\/?>/gi, "\n---\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(html: string): number {
  const text = extractPlainText(html).replace(/---/g, " ").trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function countChars(html: string): number {
  return extractPlainText(html).length;
}

export function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";
  const blocks = normalized.split(/\n{2,}/);
  return blocks
    .map((block) => {
      if (/^[-*_]{3,}$/.test(block.trim())) {
        return "<hr />";
      }
      const lines = block.split("\n").map((line) => escapeHtml(line));
      return `<p>${lines.join("<br />")}</p>`;
    })
    .join("");
}

export function markdownToSafeHtml(md: string): string {
  const rendered = marked.parse(md, { async: false, gfm: true, breaks: true });
  return sanitizeEditorHtml(typeof rendered === "string" ? rendered : "");
}

export function htmlToMarkdown(html: string): string {
  if (!html) return "";
  let md = sanitizeEditorHtml(html);

  md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_match, href: string, label: string) => `[${label}](${href.replace(/&amp;/gi, "&").replace(/[()<>\s]/g, char => encodeURIComponent(char))})`);
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_match, table: string) => {
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(row =>
      [...row[1].matchAll(/<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)].map(cell =>
        extractPlainText(cell[1]).replace(/\|/g, "\\|").replace(/\n/g, " ").trim()));
    if (!rows.length) return "";
    const width = Math.max(...rows.map(row => row.length));
    const line = (row: string[]) => "| " + Array.from({ length: width }, (_, i) => row[i] || "").join(" | ") + " |";
    return "\n\n" + [line(rows[0]), line(Array(width).fill("---")), ...rows.slice(1).map(line)].join("\n") + "\n\n";
  });

  md = md.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "# $1\n\n");
  md = md.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "## $1\n\n");
  md = md.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "### $1\n\n");
  md = md.replace(/<hr\s*\/?>/gi, "\n---\n\n");
  md = md.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**");
  md = md.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*");
  md = md.replace(/<(s|del)[^>]*>([\s\S]*?)<\/\1>/gi, "~~$2~~");
  md = md.replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, "<u>$1</u>");
  md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");
  md = md.replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, "^$1^");
  md = md.replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, "~$1~");
  md = md.replace(/<mark[^>]*>([\s\S]*?)<\/mark>/gi, "==$1==");

  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
    const clean = inner
      .replace(/<\/?p[^>]*>/gi, "\n")
      .trim()
      .split("\n")
      .map((line) => `> ${line.trim()}`)
      .join("\n");
    return `${clean}\n\n`;
  });

  md = md.replace(/<li[^>]*data-checked="true"[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner: string) => {
    const stripped = inner.replace(/<label[\s\S]*?<\/label>/gi, "").replace(/<\/?(div|p)[^>]*>/gi, "").trim();
    return `- [x] ${stripped}\n`;
  });
  md = md.replace(/<li[^>]*data-checked="false"[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner: string) => {
    const stripped = inner.replace(/<label[\s\S]*?<\/label>/gi, "").replace(/<\/?(div|p)[^>]*>/gi, "").trim();
    return `- [ ] ${stripped}\n`;
  });

  md = md.replace(/<ol([^>]*)>([\s\S]*?)<\/ol>/gi, (_m, attrs: string, inner: string) => {
    let i = Number(/start="(-?\d+)"/i.exec(attrs)?.[1] ?? 1);
    const list = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, li: string) => {
      const text = li.replace(/<\/?p[^>]*>/gi, "").trim();
      return `${i++}. ${text}\n`;
    });
    return `${list}\n`;
  });

  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const list = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, li: string) => {
      const text = li.replace(/<\/?p[^>]*>/gi, "").trim();
      if (text.startsWith("- [")) return `${text}\n`;
      return `- ${text}\n`;
    });
    return `${list}\n`;
  });

  md = md.replace(/<br\s*\/?>/gi, "  \n");
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "$1\n\n");
  md = md.replace(/<[^>]+>/g, "");

  return md
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
