import {execute,type Content} from "./db";

// Blog articles live in the existing `content` table (kind='article'), so no schema change is needed.
export const ARTICLE_KIND="article";
export const blogSections=[
 {slug:"subject-wise",category:"Subject-wise",title:"Subject-wise Articles",description:"Clear explainers on core UPSC subjects, written by our faculty and students."},
 {slug:"current-affairs",category:"Current Affairs",title:"Current Affairs",description:"Daily news explained for Prelims and Mains, with the background you need."},
] as const;
export type BlogCategory=typeof blogSections[number]["category"];
export const blogSubjects=["Polity","Governance","History","Art & Culture","Geography","Environment","Economy","Agriculture","Science & Technology","International Relations","Internal Security","Society","Ethics"];
export const authorRoles=["Faculty","Student","Founder","Guest"];

export type ArticleExtra={subject?:string;author?:string;author_role?:string;date?:string;test_slug?:string;cta_label?:string;gs_paper?:string};
export type Article=Omit<Content,"extra">&{extra:ArticleExtra};

export function sectionFor(slug?:string){return blogSections.find(section=>section.slug===slug);}
export function sectionSlug(category:string){return blogSections.find(section=>section.category===category)?.slug||"subject-wise";}

export function slugify(raw:string){
 return raw.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80);
}

/** Minutes to read at about 200 words a minute; never less than one. */
export function readingMinutes(body:string){return Math.max(1,Math.round(body.trim().split(/\s+/).filter(Boolean).length/200));}

export type TextBlock={type:"h2"|"h3"|"p"|"quote";text:string};
export type ListBlock={type:"ul"|"ol";items:string[]};
export type Block=TextBlock|ListBlock;
/**
 * Turns the plain-text article body into blocks. Writers use simple marks:
 * "## " heading, "### " sub-heading, "- " bullet, "1. " numbered point, "> " highlighted note.
 * A blank line starts a new paragraph. HTML is never interpreted.
 */
export function articleBlocks(body:string):Block[]{
 const blocks:Block[]=[];let paragraph:string[]=[];
 const flush=()=>{if(paragraph.length){blocks.push({type:"p",text:paragraph.join(" ")});paragraph=[];}};
 for(const raw of body.replace(/\r\n?/g,"\n").split("\n")){
  const line=raw.trim();
  if(!line){flush();continue;}
  const list=line.match(/^(?:([-*•])|(\d+)[.)])\s+(.*)$/);
  if(line.startsWith("### ")){flush();blocks.push({type:"h3",text:line.slice(4).trim()});}
  else if(line.startsWith("## ")){flush();blocks.push({type:"h2",text:line.slice(3).trim()});}
  else if(line.startsWith("> ")){flush();const last=blocks.at(-1);if(last?.type==="quote")last.text+=" "+line.slice(2).trim();else blocks.push({type:"quote",text:line.slice(2).trim()});}
  else if(list){flush();const type=list[1]?"ul":"ol",last=blocks.at(-1);if(last&&last.type===type)last.items.push(list[3]);else blocks.push({type,items:[list[3]]});}
  else paragraph.push(line);
 }
 flush();
 return blocks;
}

/** Splits "**bold**" marks so the article page can render them without HTML. */
export function inlineParts(text:string){return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(part=>part.startsWith("**")&&part.endsWith("**")&&part.length>4?{bold:true,text:part.slice(2,-2)}:{bold:false,text:part});}

export type TestSeriesOption={slug:string;title:string;subject?:string};
/**
 * The call to action at the end of every article. A chosen test series links straight to it;
 * otherwise readers land on the mock test list already searched for the article's subject.
 */
export function articleCta(article:Pick<Article,"extra">,tests:TestSeriesOption[]){
 const subject=article.extra.subject?.trim();
 const chosen=article.extra.test_slug?tests.find(test=>test.slug===article.extra.test_slug):undefined;
 const label=article.extra.cta_label?.trim()||(subject?`Practise ${subject} MCQs`:"Practise UPSC MCQs");
 if(chosen)return {label,href:`/test-series/${chosen.slug}`,detail:chosen.title};
 return {label,href:subject?`/test-series/?q=${encodeURIComponent(subject)}`:"/test-series/",detail:subject?`${subject} mock tests`:"All mock tests"};
}

function row(value:Record<string,unknown>):Article{return {...value,extra:JSON.parse(String(value.extra||"{}"))} as unknown as Article;}
const sortKey="COALESCE(json_extract(extra,'$.date'),'') DESC,id DESC";

export async function listArticles({category,subject,published=true,limit=60}:{category?:string;subject?:string;published?:boolean;limit?:number}={}):Promise<Article[]>{
 const where=["kind=?"],args:(string|number)[]=[ARTICLE_KIND];
 if(published)where.push("published=1");
 if(category){where.push("category=?");args.push(category);}
 if(subject){where.push("json_extract(extra,'$.subject')=?");args.push(subject);}
 args.push(limit);
 const result=await execute({sql:`SELECT id,kind,slug,title,summary,'' AS body,category,published,extra FROM content WHERE ${where.join(" AND ")} ORDER BY ${sortKey} LIMIT ?`,args});
 return result.rows.map(value=>row(value as unknown as Record<string,unknown>));
}
export async function getArticleById(id:number){
 const result=await execute({sql:"SELECT * FROM content WHERE kind=? AND id=? LIMIT 1",args:[ARTICLE_KIND,id]});
 return result.rows[0]?row(result.rows[0] as unknown as Record<string,unknown>):undefined;
}
export async function getArticle(slug:string,published=true){
 const result=await execute({sql:"SELECT * FROM content WHERE kind=? AND slug=?"+(published?" AND published=1":"")+" LIMIT 1",args:[ARTICLE_KIND,slug]});
 return result.rows[0]?row(result.rows[0] as unknown as Record<string,unknown>):undefined;
}
export async function relatedArticles(article:Article,limit=3){
 const result=await execute({sql:`SELECT id,kind,slug,title,summary,'' AS body,category,published,extra FROM content WHERE kind=? AND published=1 AND id!=? ORDER BY (json_extract(extra,'$.subject')=?) DESC,(category=?) DESC,${sortKey} LIMIT ?`,args:[ARTICLE_KIND,article.id,article.extra.subject||"",article.category,limit]});
 return result.rows.map(value=>row(value as unknown as Record<string,unknown>));
}
export async function testSeriesOptions():Promise<TestSeriesOption[]>{
 const result=await execute({sql:"SELECT slug,title,extra FROM content WHERE kind='course' AND category='Test Series' AND published=1 ORDER BY title",args:[]});
 return result.rows.map(value=>({slug:String(value.slug),title:String(value.title),subject:String(JSON.parse(String(value.extra||"{}")).subject||"")||undefined}));
}

export function formatArticleDate(date?:string){
 if(!date||Number.isNaN(Date.parse(date)))return "";
 return new Date(date+"T00:00:00+05:30").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"});
}
export function todayInIndia(){return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});}
