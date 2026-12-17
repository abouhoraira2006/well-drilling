import { marked } from "marked";

marked.setOptions({
  gfm: true,
  breaks: false,
});

export function renderInlineMarkdown(raw: string): string {
  return marked.parseInline(raw) as string;
}

export function renderMarkdownDocument(raw: string): string {
  const cleaned = raw.replace(/<!--[\s\S]*?-->/g, "");
  return marked.parse(cleaned) as string;
}
