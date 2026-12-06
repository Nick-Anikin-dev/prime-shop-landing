import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PostCard } from "@/components/blog/PostCard";
import { CRM_SIGN_UP } from "@/lib/paths";
import { DEFAULT_COVER, absoluteUrl, formatDate, getPost, getPosts, toMeta } from "@/lib/blog";

export const dynamicParams = false;

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  const url = `/blog/${post.slug}`;
  const image = post.cover ?? DEFAULT_COVER;
  const title = post.seoTitle ?? (post.title.length <= 50 ? `${post.title} | Prime Shop` : post.title);

  return {
    title,
    description: post.description,
    keywords: post.tags.length ? post.tags : undefined,
    alternates: { canonical: url },
    robots: post.draft ? { index: false, follow: false } : undefined,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      locale: "ru_RU",
      siteName: "Prime Shop",
      url,
      publishedTime: post.pubDate,
      modifiedTime: post.updatedDate ?? post.pubDate,
      tags: post.tags,
      images: [{ url: image, width: 1600, height: 900, alt: post.coverAlt ?? post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [image],
    },
  };
}

export default async function BlogPost({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const url = absoluteUrl(`/blog/${post.slug}`);
  const more = getPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3)
    .map(toMeta);

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      image: absoluteUrl(post.cover ?? DEFAULT_COVER),
      datePublished: post.pubDate,
      dateModified: post.updatedDate ?? post.pubDate,
      inLanguage: "ru",
      mainEntityOfPage: url,
      keywords: post.tags.join(", ") || undefined,
      author: { "@type": "Organization", name: "Prime Shop", url: absoluteUrl("/") },
      publisher: {
        "@type": "Organization",
        name: "Prime Shop",
        url: absoluteUrl("/"),
        logo: { "@type": "ImageObject", url: absoluteUrl("/img/android-chrome-192x192.png") },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Блог", item: absoluteUrl("/blog") },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  if (post.faq.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return (
    <>
      <JsonLd data={jsonLd} />
      <article className="wrap">
        <nav aria-label="Навигация" className="crumbs">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog">Блог</Link>
        </nav>

        <header className="post-head">
          {post.draft ? <span className="post-draft">Черновик, на сайте не виден</span> : null}
          <h1>{post.title}</h1>
          <p className="lead">{post.description}</p>
          <div className="post-meta">
            <time dateTime={post.pubDate}>{formatDate(post.pubDate)}</time>
            {post.updatedDate ? <span>· обновлено {formatDate(post.updatedDate)}</span> : null}
            <span>· {post.minutes} мин чтения</span>
          </div>
        </header>

        <div className="post-layout">
          {post.toc.length > 2 ? (
            <aside className="post-toc" aria-label="Содержание">
              <p className="post-toc-title">Содержание</p>
              <ol>
                {post.toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.text}</a>
                  </li>
                ))}
              </ol>
            </aside>
          ) : null}

          <div className="post-body">
            <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />

            {post.faq.length > 0 ? (
              <section className="post-faq" aria-labelledby="faq">
                <h2 id="faq">Частые вопросы</h2>
                {post.faq.map((f) => (
                  <details key={f.q}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </section>
            ) : null}

            {post.tags.length > 0 ? (
              <ul className="post-tags">
                {post.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}

            <aside className="post-cta">
              <div>
                <p className="post-cta-title">Касса, склад и отчёты в одной программе</p>
                <p>Prime Shop работает в браузере, цены в BYN. 30 дней бесплатно, карта не нужна.</p>
              </div>
              <div className="post-cta-actions">
                <a href={CRM_SIGN_UP} className="btn btn-primary">
                  Попробовать бесплатно
                </a>
                <Link href="/#pricing" className="btn btn-ghost">
                  Тарифы
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </article>

      {more.length > 0 ? (
        <section className="section bg-gray post-more">
          <div className="wrap">
            <h2 className="h2">Ещё в блоге</h2>
            <div className="post-grid">
              {more.map((p) => (
                <PostCard key={p.slug} post={p} headingLevel={3} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
