import mammoth from "mammoth";
import HTMLtoDOCX from "@turbodocx/html-to-docx";
import { sanitizeEditorHtml } from "./sanitize";

// Word files are ZIP containers. Bound expansion before asking the converter
// to read them; no document files are ever extracted into the user's folders.
function checkWordArchive(data: Buffer) {
  let end = -1;
  for (let i = data.length - 22; i >= Math.max(0, data.length - 65557); i--) {
    if (data.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error("This is not a valid DOCX file.");
  const count = data.readUInt16LE(end + 10);
  let at = data.readUInt32LE(end + 16), expanded = 0;
  if (count > 2048) throw new Error("This Word document has too many embedded parts.");
  for (let i = 0; i < count; i++) {
    if (at + 46 > data.length || data.readUInt32LE(at) !== 0x02014b50) throw new Error("The Word file is damaged.");
    const size = data.readUInt32LE(at + 24);
    expanded += size;
    if (size > 16 * 1024 * 1024 || expanded > 32 * 1024 * 1024) throw new Error("This Word document is too large to import.");
    at += 46 + data.readUInt16LE(at + 28) + data.readUInt16LE(at + 30) + data.readUInt16LE(at + 32);
  }
}
type WordNode = { type?: string; alignment?: string; styleName?: string; children?: WordNode[] };
const alignments = ["center", "right", "justify"];
const tags = ["p", "h1", "h2", "h3"];
const alignmentMap = alignments.flatMap(align => tags.map(tag => `p[style-name='Onion-${align}-${tag}'] => ${tag}.onion-${align}:fresh`));
function preserveAlignment(node: WordNode): WordNode {
  if (node.type === "paragraph") {
    const align = node.alignment === "both" ? "justify" : node.alignment;
    if (align && alignments.includes(align)) {
      const heading = /^heading([123])$/i.exec((node.styleName || "").replace(/\s/g, ""));
      node.styleName = `Onion-${align}-${heading ? "h" + heading[1] : "p"}`;
    }
  }
  node.children?.forEach(preserveAlignment);
  return node;
}
export async function importWord(data: Buffer): Promise<string> {
  checkWordArchive(data);
  const result = await mammoth.convertToHtml({ buffer: data }, {
    externalFileAccess: false,
    styleMap: [...alignmentMap, "u => u"],
    transformDocument: preserveAlignment,
    includeEmbeddedStyleMap: false,
    ignoreEmptyParagraphs: false,
    convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
  });
  const html = sanitizeEditorHtml(result.value.replace(/class="onion-(center|right|justify)"/g, 'style="text-align:$1"'));
  if (html.length > 500_000) throw new Error("The converted manuscript exceeds the text size limit.");
  return html;
}
export async function exportWord(html: string, title: string, font: string, fontSize: number): Promise<Buffer> {
  const safe = sanitizeEditorHtml(html).replace(/<ol start="(-?\d+)"/g, '<ol start="$1" data-start="$1"');
  const result = await HTMLtoDOCX(safe, null, {
    title, font, fontSize: Math.round(fontSize * 1.5), decodeUnicode: true,
    table: { row: { cantSplit: true } }, browserLayout: true,
  });
  if (Buffer.isBuffer(result)) return result;
  return Buffer.from(result instanceof Blob ? await result.arrayBuffer() : result as ArrayBuffer);
}
