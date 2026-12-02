"use server";
import {revalidatePath} from "next/cache";
import {requireStaff} from "@/lib/auth";
import {execute} from "@/lib/db";
import {ARTICLE_KIND,authorRoles,blogSections,blogSubjects,slugify,type ArticleExtra} from "@/lib/blog";

const text=(data:FormData,key:string,max:number)=>String(data.get(key)??"").trim().slice(0,max);

export async function saveArticle(_state:string,data:FormData){
 const staff=await requireStaff();
 const id=Number(data.get("id")||0);
 const title=text(data,"title",200);if(title.length<5)return "Add a title of at least 5 characters.";
 const slug=slugify(text(data,"slug",100)||title);if(!slug)return "Use English letters or numbers in the web address.";
 const category=text(data,"category",40);if(!blogSections.some(section=>section.category===category))return "Choose Subject-wise Articles or Current Affairs.";
 const subject=text(data,"subject",60);if(subject&&!blogSubjects.includes(subject))return "Choose a subject from the list.";
 const body=text(data,"body",60000);if(body.length<50)return "The article body looks too short.";
 const date=text(data,"date",10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return "Choose a publish date.";
 const role=text(data,"author_role",20);
 const extra:ArticleExtra={subject:subject||undefined,author:text(data,"author",80)||undefined,author_role:authorRoles.includes(role)?role:undefined,date,gs_paper:text(data,"gs_paper",60)||undefined,test_slug:text(data,"test_slug",120)||undefined,cta_label:text(data,"cta_label",80)||undefined};
 const summary=text(data,"summary",400),published=data.get("published")==="on"?1:0;
 const args=[slug,title,summary,body,category,published,JSON.stringify(extra)];
 try{
  if(id)await execute({sql:"UPDATE content SET slug=?,title=?,summary=?,body=?,category=?,published=?,extra=? WHERE id=? AND kind=?",args:[...args,id,ARTICLE_KIND]});
  else await execute({sql:"INSERT INTO content(slug,title,summary,body,category,published,extra,kind) VALUES (?,?,?,?,?,?,?,?)",args:[...args,ARTICLE_KIND]});
 }catch(error){
  if(String(error).includes("UNIQUE"))return "Another article already uses that web address. Change the title or the web address.";
  throw error;
 }
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[staff.id,`${id?"Updated":"Created"} article ${slug}${published?" (published)":" (draft)"}`]});
 revalidatePath("/staff/articles");revalidatePath("/blog");
 return published?`Published. It is live at /blog/${slug}/`:`Saved as a draft. Preview it at /blog/${slug}/`;
}

export async function togglePublished(data:FormData){
 const staff=await requireStaff(),id=Number(data.get("id")||0);if(!id)return;
 await execute({sql:"UPDATE content SET published=1-published WHERE id=? AND kind=?",args:[id,ARTICLE_KIND]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[staff.id,`Toggled article ${id}`]});
 revalidatePath("/staff/articles");revalidatePath("/blog");
}

export async function deleteArticle(data:FormData){
 const staff=await requireStaff(),id=Number(data.get("id")||0);if(!id)return;
 const row=(await execute({sql:"SELECT slug FROM content WHERE id=? AND kind=?",args:[id,ARTICLE_KIND]})).rows[0];if(!row)return;
 await execute({sql:"DELETE FROM content WHERE id=? AND kind=?",args:[id,ARTICLE_KIND]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[staff.id,`Deleted article ${String(row.slug)}`]});
 revalidatePath("/staff/articles");revalidatePath("/blog");revalidatePath(`/blog/${String(row.slug)}/`);
}
