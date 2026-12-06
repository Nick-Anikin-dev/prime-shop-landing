import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PostCard } from "@/components/blog/PostCard";
import { BLOG_DESCRIPTION, BLOG_TITLE, absoluteUrl, getPosts, toMeta } from "@/lib/blog";

const title = "Блог Prime Shop — учёт, касса и склад в магазине";

export const metadata: Metadata = {
  title,
  description: BLOG_DESCRIPTION,
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": [{ url: "/blog/rss.xml", title: BLOG_TITLE }] },
  },
  openGraph: {
    title,
    description: BLOG_DESCRIPTION,
    type: "website",
    locale: "ru_RU",
    siteName: "Prime Shop",
    url: "/blog",
  },
};

export default function BlogIndex() {
  const posts = getPosts().map(toMeta);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      url: absoluteUrl("/blog"),
      inLanguage: "ru",
      publisher: { "@type": "Organization", name: "Prime Shop", url: absoluteUrl("/") },
      blogPost: posts.map((p) => ({
        "@type": "BlogPosting",
        headline: p.title,
        url: absoluteUrl(`/blog/${p.slug}`),
        datePublished: p.pubDate,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Блог", item: absoluteUrl("/blog") },
      ],
    },
  ];

  return (
    <div className="wrap">
      <JsonLd data={jsonLd} />
      <nav aria-label="Навигация" className="crumbs">
        <Link href="/">Главная</Link>
        <span aria-hidden="true">/</span>
        <span>Блог</span>
      </nav>
      <header className="blog-head">
        <h1>Блог о работе магазина</h1>
        <p className="lead">
          Учёт товаров, касса, инвентаризация и отчёты. Пишем для владельцев небольших магазинов в Беларуси, с
          примерами и цифрами.
        </p>
      </header>
      {posts.length === 0 ? (
        <p className="lead">Скоро здесь появятся первые статьи.</p>
      ) : (
        <div className="post-grid">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
