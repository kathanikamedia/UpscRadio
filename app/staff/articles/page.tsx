import { Suspense } from "react";
import { ArticleBody } from "@/components/article-body";
import Link from "next/link";
import {requireStaff} from "@/lib/auth";
import {ActionForm} from "@/components/action-form";
import {authorRoles,blogSections,blogSubjects,formatArticleDate,getArticleById,listArticles,testSeriesOptions,todayInIndia} from "@/lib/blog";
import {saveArticle,togglePublished,deleteArticle} from "./actions";
import {ConfirmSubmit} from "@/components/confirm-submit";
export const dynamic="force-dynamic";
export const metadata={title:"Articles",robots:{index:false,follow:false}};

export default async function Articles({searchParams}:{searchParams:Promise<{edit?:string}>}){
 await requireStaff();
 const query=await searchParams;
 const [tests,item]=await Promise.all([testSeriesOptions(),query.edit?getArticleById(Number(query.edit)):undefined]);
 const extra=item?.extra||{};
 return <section className="staff-page">
  <header className="staff-page-header"><div><p className="eyebrow">BLOG</p><h1>Blog articles</h1><p>Write and publish Subject-wise Articles and Current Affairs. Each article ends with a button to a related test series.</p></div><Link className="button" href="/staff/articles/#write">Write a new article</Link><a className="button secondary" href="#manage-items">Edit or delete items</a></header>
  <section className="section article-editor" id="write" style={{scrollMarginTop:110}}>
   <h2>{item?"Edit article":"Write a new article"}</h2>
   <ActionForm key={item?.id||"new"} action={saveArticle} label={item?"Save changes":"Save article"}>
    {item?<input type="hidden" name="id" value={item.id}/>:null}
    <fieldset className="article-editor-fields"><legend>Article details</legend>
     <label className="wide">Title<input name="title" required minLength={5} maxLength={200} defaultValue={item?.title} placeholder="MSP for pulses: what changed and why it matters"/></label>
     <label>Section<select name="category" defaultValue={item?.category||"Current Affairs"}>{blogSections.map(section=><option key={section.slug} value={section.category}>{section.title}</option>)}</select></label>
     <label>Subject<select name="subject" defaultValue={extra.subject||""}><option value="">Choose a subject</option>{blogSubjects.map(subject=><option key={subject}>{subject}</option>)}</select></label>
     <label>Written by<input name="author" maxLength={80} defaultValue={extra.author} placeholder="Author's name"/></label>
     <label>Author is<select name="author_role" defaultValue={extra.author_role||"Faculty"}>{authorRoles.map(role=><option key={role}>{role}</option>)}</select></label>
     <label>Publish date<input name="date" type="date" required defaultValue={extra.date||todayInIndia()}/></label>
     <label>GS paper (optional)<input name="gs_paper" maxLength={60} defaultValue={extra.gs_paper} placeholder="GS Paper 3"/></label>
     <label className="wide">Short summary<textarea name="summary" rows={2} maxLength={400} defaultValue={item?.summary} placeholder="One or two lines shown on the blog list."/></label>
     </fieldset><fieldset className="article-editor-fields"><legend>Article content</legend><ArticleBody initial={item?.body}/>
     </fieldset><fieldset className="article-editor-fields"><legend>Publish settings</legend><label>Test series button links to<select name="test_slug" defaultValue={extra.test_slug||""}><option value="">Mock tests for the article's subject</option>{tests.map(test=><option key={test.slug} value={test.slug}>{test.title}</option>)}</select></label>
     <label>Button text (optional)<input name="cta_label" maxLength={80} defaultValue={extra.cta_label} placeholder="Practise Agriculture MCQs"/></label>
     <label>Web address (optional)<input name="slug" maxLength={100} defaultValue={item?.slug} placeholder="Made from the title"/></label>
     <label className="article-publish"><input type="checkbox" name="published" defaultChecked={Boolean(item?.published)}/>Publish now</label>
    </fieldset>
   </ActionForm>
   {item?<p><Link href="/staff/articles/#write">Write a new article instead</Link></p>:null}
  </section>
 <Suspense fallback={<p role="status">Loading articles…</p>}><ArticleList/></Suspense></section>;
}

async function ArticleList(){const articles=await listArticles({published:false,limit:200});return <section className="section"><h2 id="manage-items">All articles</h2>{articles.length?<table className="coupon-table article-table"><thead><tr><th>Title</th><th>Section</th><th>Author</th><th>Date</th><th>Status</th><th></th></tr></thead><tbody>{articles.map(article=><tr key={article.id}><td><strong>{article.title}</strong>{article.extra.subject?<small>{article.extra.subject}</small>:null}</td><td>{article.category}</td><td>{article.extra.author||"—"}</td><td>{formatArticleDate(article.extra.date)}</td><td><span className={article.published?"pill pill-live":"pill pill-draft"}>{article.published?"Published":"Draft"}</span></td><td><div className="table-actions"><Link className="board-btn primary" href={`?edit=${article.id}#write`}>Edit</Link><Link className="board-btn" href={`/blog/${article.slug}/`} target="_blank">{article.published?"View":"Preview"}</Link><form action={togglePublished}><input type="hidden" name="id" value={article.id}/><button className="board-btn">{article.published?"Unpublish":"Publish"}</button></form><ConfirmSubmit action={deleteArticle} fields={{id:article.id}} className="board-btn danger" iconOnly question={`Delete the article “${article.title}”? This cannot be undone.`}/></div></td></tr>)}</tbody></table>:<p>No articles yet. Use the editor above to write the first one.</p>}</section>;}
