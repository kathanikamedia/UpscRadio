import Link from "next/link";
import {formatArticleDate,type Article} from "@/lib/blog";

export function ArticleCard({article}:{article:Article}){
 const {subject,author,date}=article.extra;
 return <article className="article-card">
  <p className="article-card-tags"><span>{article.category==="Current Affairs"?"Current Affairs":"Subject-wise"}</span>{subject?<span>{subject}</span>:null}</p>
  <h3><Link href={`/blog/${article.slug}/`}>{article.title}</Link></h3>
  {article.summary?<p className="article-card-summary">{article.summary}</p>:null}
  <p className="article-card-meta">{author?<span translate="no">{author}</span>:null}{date?<time dateTime={date}>{formatArticleDate(date)}</time>:null}</p>
 </article>;
}
