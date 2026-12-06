import Link from "next/link";
import { DEFAULT_COVER, formatDate, type PostMeta } from "@/lib/blog";

export function PostCard({ post, headingLevel = 2 }: { post: PostMeta; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article className="post-card">
      <img
        src={post.cover ?? DEFAULT_COVER}
        alt=""
        width={1600}
        height={900}
        loading="lazy"
        decoding="async"
        className="post-card-cover"
      />
      <div className="post-card-body">
        <div className="post-meta">
          <time dateTime={post.pubDate}>{formatDate(post.pubDate)}</time>
          <span>· {post.minutes} мин чтения</span>
        </div>
        <Heading className="post-card-title">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </Heading>
        <p className="post-card-desc">{post.description}</p>
      </div>
    </article>
  );
}
