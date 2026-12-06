import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked, type Tokens } from "marked";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const SITE = "https://prime-shop.by";

export const BLOG_TITLE = "Блог Prime Shop";
export const BLOG_DESCRIPTION =
  "Статьи для владельцев магазинов в Беларуси: учёт товаров, касса, инвентаризация, наценка, документы и отчёты. Простым языком и с примерами.";
export const DEFAULT_COVER = "/img/blog/cover-default.webp";

export interface FaqItem {
  q: string;
  a: string;
}

export interface TocItem {
  id: string;
  text: string;
}

export interface PostMeta {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  pubDate: string;
  updatedDate?: string;
  tags: string[];
  cover?: string;
  coverAlt?: string;
  draft: boolean;
  minutes: number;
}

export interface Post extends PostMeta {
  html: string;
  toc: TocItem[];
  faq: FaqItem[];
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya", і: "i", ў: "u",
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toIsoDate(value: unknown, field: string, file: string): string {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${file}: поле ${field} не похоже на дату`);
  }
  return date.toISOString().slice(0, 10);
}

function requireString(data: Record<string, unknown>, field: string, file: string, min: number, max: number): string {
  const value = data[field];
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
    throw new Error(`${file}: поле ${field} обязательно, длина ${min}–${max} символов`);
  }
  return value.trim();
}

function readingMinutes(body: string): number {
  const words = body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

function renderMarkdown(body: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const marked = new Marked({ gfm: true });

  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        if (token.depth !== 2 && token.depth !== 3) {
          return `<h${token.depth}>${inner}</h${token.depth}>\n`;
        }
        let id = slugify(token.text) || `section-${used.size + 1}`;
        while (used.has(id)) id = `${id}-2`;
        used.add(id);
        if (token.depth === 2) toc.push({ id, text: token.text.replace(/[*_`]/g, "") });
        return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const inner = this.parser.parseInline(token.tokens);
        const external = /^https?:\/\//.test(token.href) && !token.href.startsWith(SITE);
        const title = token.title ? ` title="${token.title}"` : "";
        const rel = external ? ` target="_blank" rel="noopener"` : "";
        return `<a href="${token.href}"${title}${rel}>${inner}</a>`;
      },
    },
  });

  const html = (marked.parse(body) as string)
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");

  return { html, toc };
}

function parseFaq(value: unknown, file: string): FaqItem[] {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error(`${file}: faq должен быть списком`);
  return value.map((item, i) => {
    if (!item || typeof item.q !== "string" || typeof item.a !== "string") {
      throw new Error(`${file}: faq[${i}] нужны поля q и a`);
    }
    return { q: item.q.trim(), a: item.a.trim() };
  });
}

function loadFile(file: string): Post {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, content } = matter(raw);

  const title = requireString(data, "title", file, 5, 90);
  const description = requireString(data, "description", file, 50, 200);
  const { html, toc } = renderMarkdown(content);

  return {
    slug,
    title,
    seoTitle: typeof data.seoTitle === "string" ? data.seoTitle : undefined,
    description,
    pubDate: toIsoDate(data.pubDate, "pubDate", file),
    updatedDate: data.updatedDate ? toIsoDate(data.updatedDate, "updatedDate", file) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover: typeof data.cover === "string" ? data.cover : undefined,
    coverAlt: typeof data.coverAlt === "string" ? data.coverAlt : undefined,
    draft: data.draft === true,
    minutes: readingMinutes(content),
    html,
    toc,
    faq: parseFaq(data.faq, file),
  };
}

let cache: Post[] | null = null;

export function getPosts(): Post[] {
  if (cache) return cache;
  if (!fs.existsSync(BLOG_DIR)) return [];
  const showDrafts = process.env.NODE_ENV !== "production";
  cache = fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map(loadFile)
    .filter((p) => showDrafts || !p.draft)
    .sort((a, b) => b.pubDate.localeCompare(a.pubDate) || a.title.localeCompare(b.title));
  return cache;
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}

export function toMeta(post: Post): PostMeta {
  const { html: _html, toc: _toc, faq: _faq, ...meta } = post;
  return meta;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${iso}T00:00:00Z`))
    .replace(/\s?г\.$/, "");
}

export function absoluteUrl(p: string): string {
  return new URL(p, SITE).href;
}
