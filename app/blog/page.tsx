import {Suspense} from "react";
import {Localized} from "@/components/localized";
import Link from "next/link";
import {ArticleCard} from "@/components/article-card";
import {blogSections,blogSubjects,listArticles,sectionFor} from "@/lib/blog";
export const dynamic="force-dynamic";
export const metadata={title:"Blog",description:"Subject-wise articles and daily current affairs for UPSC preparation, written by UPSC Radio faculty and students."};

export default async function Blog({searchParams}:{searchParams:Promise<{section?:string;subject?:string}>}){
 const params=await searchParams,section=sectionFor(params.section),subject=blogSubjects.includes(String(params.subject))?String(params.subject):undefined;

 const link=(next:{section?:string;subject?:string})=>{const query=new URLSearchParams(Object.entries(next).filter(([,value])=>value) as [string,string][]).toString();return "/blog/"+(query?"?"+query:"");};
 return <Localized>{<>
  <section className="page-head blog-head"><div className="wrap"><p className="eyebrow">UPSC RADIO BLOG</p><h1>{section?.title||"Read. Revise. Practise."}</h1><p>{section?.description||"Subject-wise explainers and daily current affairs from our faculty and students. Every article ends with practice questions on the same topic."}</p></div></section>
  <section className="wrap section blog-library">
   <nav className="blog-tabs" aria-label="Blog sections"><Link href={link({subject})} aria-current={!section?"page":undefined}>All articles</Link>{blogSections.map(item=><Link key={item.slug} href={link({section:item.slug,subject})} aria-current={section?.slug===item.slug?"page":undefined}>{item.title}</Link>)}</nav>
   <div className="blog-subjects" aria-label="Filter by subject"><Link href={link({section:section?.slug})} aria-current={!subject?"true":undefined}>All subjects</Link>{blogSubjects.map(item=><Link key={item} href={link({section:section?.slug,subject:item})} aria-current={subject===item?"true":undefined}>{item}</Link>)}</div>
   <Suspense key={link({section:section?.slug,subject})} fallback={<p role="status">Loading articles…</p>}><BlogResults category={section?.category} subject={subject}/></Suspense>
  </section>
 </>}</Localized>;
}

async function BlogResults({category,subject}:{category?:string;subject?:string}){
 const articles=await listArticles({category,subject});
 return <Localized>{articles.length?<div className="article-grid">{articles.map(article=><ArticleCard key={article.id} article={article}/>)}</div>:<div className="blog-empty"><h2>New articles are on the way.</h2><p>{subject||category?"Nothing here yet. Try another subject or section.":"Our faculty and students publish here every day. Check back soon."}</p>{subject||category?<Link className="button secondary" href="/blog/">See all articles</Link>:<Link className="button" href="/test-series/">Explore mock tests</Link>}</div>}</Localized>;
}
