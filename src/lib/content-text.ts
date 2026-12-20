import type { ContentBlock } from "./types";

/**
 * Bài giới thiệu sản phẩm ở dạng chữ để sửa trong ô nhập:
 *   ## Tiêu đề mục
 *   - Một dòng trong danh sách
 *   Đoạn văn thường (các đoạn cách nhau bằng một dòng trống)
 */
export function blocksToText(blocks: ContentBlock[]) {
  return blocks
    .map((b) =>
      b.type === "heading" ? `## ${b.text}` : b.type === "list" ? b.items.map((i) => `- ${i}`).join("\n") : b.text,
    )
    .join("\n\n");
}

export function textToBlocks(text: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ type: "heading", text: line.slice(3).trim() });
    } else if (/^[-•*]\s+/.test(line)) {
      flush();
      const item = line.replace(/^[-•*]\s+/, "");
      const last = blocks.at(-1);
      if (last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Mỗi dòng "đường-dẫn | mô tả ảnh" → ảnh */
export function linesToImages(text: string, fallbackAlt: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [src, ...alt] = line.split("|");
      return { src: src.trim(), alt: alt.join("|").trim() || fallbackAlt };
    });
}

export const imagesToLines = (images: { src: string; alt: string }[]) =>
  images.map((i) => `${i.src} | ${i.alt}`).join("\n");

export const linesToList = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
