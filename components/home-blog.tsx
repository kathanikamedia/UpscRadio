import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listArticles } from "@/lib/blog";
import { ArticleCard } from "./article-card";
import { SiteText } from "./site-language";

export async function HomeBlog() {
  const articles = await listArticles({ limit: 3 });
  if (!articles.length) return null;

  return <section className="wrap home-blog" aria-labelledby="home-blog-title">
    <header className="home-blog-heading">
      <h2 id="home-blog-title"><SiteText>Latest from the blog</SiteText></h2>
      <Link href="/blog/"><SiteText>View all articles</SiteText><ArrowRight size={17} aria-hidden="true"/></Link>
    </header>
    <div className="article-grid">
      {articles.map(article => <ArticleCard key={article.id} article={article}/>)}
    </div>
  </section>;
}
