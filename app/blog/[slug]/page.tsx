import {Localized} from "@/components/localized";
import Link from "next/link";
import {notFound} from "next/navigation";
import {currentUser} from "@clerk/nextjs/server";
import {ClipboardCheck} from "lucide-react";
import {ArticleCard} from "@/components/article-card";
import {identity} from "@/lib/auth";
import {articleBlocks,articleCta,formatArticleDate,getArticle,inlineParts,type TextBlock,readingMinutes,relatedArticles,sectionSlug,testSeriesOptions,type Article} from "@/lib/blog";
export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};

// Staff can open a draft from the Articles workspace before it goes live.
async function findArticle(slug:string):Promise<{article?:Article;draft:boolean}>{
 const live=await getArticle(slug);if(live)return {article:live,draft:false};
 if(!await identity())return {draft:false};
 const role=String((await currentUser())?.publicMetadata.role||"");
 if(!["admin","counsellor","faculty"].includes(role))return {draft:false};
 return {article:await getArticle(slug,false),draft:true};
}
export async function generateMetadata({params}:Props){
 const article=await getArticle((await params).slug);
 return article?{title:article.title,description:article.summary||undefined}:{title:"Blog"};
}
function Inline({text}:{text:string}){return <>{inlineParts(text).map((part,index)=>part.bold?<strong key={index}>{part.text}</strong>:part.text)}</>;}

export default async function ArticlePage({params}:Props){
 const {article,draft}=await findArticle((await params).slug);
 if(!article)notFound();
 const [tests,related]=await Promise.all([testSeriesOptions(),relatedArticles(article)]);
 const cta=articleCta(article,tests),{subject,author,author_role,date,gs_paper}=article.extra;
 return <Localized>{<>
  {draft?<p className="article-draft-banner">Draft preview. Only staff can see this until it is published.</p>:null}
  <article className="wrap article-page">
   <nav className="article-crumbs" aria-label="Breadcrumb"><Link href="/blog/">Blog</Link><span aria-hidden="true">/</span><Link href={`/blog/?section=${sectionSlug(article.category)}`}>{article.category==="Current Affairs"?"Current Affairs":"Subject-wise Articles"}</Link>{subject?<><span aria-hidden="true">/</span><Link href={`/blog/?section=${sectionSlug(article.category)}&subject=${encodeURIComponent(subject)}`}>{subject}</Link></>:null}</nav>
   <header className="article-header">
    <p className="article-card-tags">{subject?<span>{subject}</span>:null}{gs_paper?<span>{gs_paper}</span>:null}</p>
    <h1>{article.title}</h1>
    {article.summary?<p className="article-standfirst">{article.summary}</p>:null}
    <p className="article-byline">{author?<span><strong translate="no">{author}</strong>{author_role?` · ${author_role}`:""}</span>:null}{date?<time dateTime={date}>{formatArticleDate(date)}</time>:null}<span>{readingMinutes(article.body)} min read</span></p>
   </header>
   <div className="article-body">{articleBlocks(article.body).map((block,index)=>{
    if(block.type==="ul"||block.type==="ol"){const List=block.type;return <List key={index}>{block.items.map((item,i)=><li key={i}><Inline text={item}/></li>)}</List>;}
    if(block.type==="h2")return <h2 key={index}>{block.text}</h2>;
    if(block.type==="h3")return <h3 key={index}>{block.text}</h3>;
    if(block.type==="quote")return <aside key={index} className="article-note"><Inline text={block.text}/></aside>;
    return <p key={index}><Inline text={(block as TextBlock).text}/></p>;
   })}</div>
   <aside className="article-cta" aria-label="Practise this topic">
    <ClipboardCheck size={30} strokeWidth={1.6} aria-hidden="true"/>
    <div><p className="eyebrow">TEST WHAT YOU JUST READ</p><h2>{cta.label}</h2><p>{cta.detail}</p></div>
    <Link className="button" href={cta.href}>Start practising ↗</Link>
   </aside>
  </article>
  {related.length?<section className="wrap section article-related"><h2>Keep reading</h2><div className="article-grid">{related.map(item=><ArticleCard key={item.id} article={item}/>)}</div></section>:null}
 </>}</Localized>;
}
