import test from "node:test";
import assert from "node:assert/strict";
process.env.DATABASE_URL="file::memory:";
const {execute,closeDatabase}=await import("../lib/db");
const {articleBlocks,articleCta,inlineParts,slugify,readingMinutes,listArticles,getArticle,relatedArticles}=await import("../lib/blog");
test.after(()=>closeDatabase());

test("article bodies become headings, lists, notes and paragraphs without HTML",()=>{
 const blocks=articleBlocks("Intro line one\nline two\n\n## Why it matters\n- First\n- Second\n1. Step\n> Prelims fact\n\n<script>alert(1)</script>");
 assert.deepEqual(blocks,[{type:"p",text:"Intro line one line two"},{type:"h2",text:"Why it matters"},{type:"ul",items:["First","Second"]},{type:"ol",items:["Step"]},{type:"quote",text:"Prelims fact"},{type:"p",text:"<script>alert(1)</script>"}]);
 assert.deepEqual(inlineParts("A **key** point"),[{bold:false,text:"A "},{bold:true,text:"key"},{bold:false,text:" point"}]);
 assert.equal(slugify("MSP for Pulses & Oilseeds: 2026!"),"msp-for-pulses-and-oilseeds-2026");
 assert.equal(readingMinutes("word ".repeat(450)),2);
});

test("the closing button links to the chosen test series, or to mock tests for the subject",()=>{
 const tests=[{slug:"agri-mock",title:"Agriculture Mock Test"}];
 assert.deepEqual(articleCta({extra:{subject:"Agriculture",test_slug:"agri-mock"}},tests),{label:"Practise Agriculture MCQs",href:"/test-series/agri-mock",detail:"Agriculture Mock Test"});
 assert.deepEqual(articleCta({extra:{subject:"Agriculture"}},tests),{label:"Practise Agriculture MCQs",href:"/test-series/?q=Agriculture",detail:"Agriculture mock tests"});
 assert.equal(articleCta({extra:{subject:"Polity",test_slug:"removed",cta_label:"Try 20 Polity questions"}},tests).label,"Try 20 Polity questions");
 assert.equal(articleCta({extra:{}},tests).href,"/test-series/");
});

test("blog lists published articles newest first and hides drafts",async()=>{
 const add=(slug:string,category:string,published:number,extra:object)=>execute({sql:"INSERT INTO content(kind,slug,title,summary,body,category,published,extra) VALUES ('article',?,?,?,?,?,?,?)",args:[slug,slug,"",`Body of ${slug}`,category,published,JSON.stringify(extra)]});
 await add("old","Current Affairs",1,{date:"2026-11-01",subject:"Agriculture"});
 await add("new","Current Affairs",1,{date:"2026-11-28",subject:"Economy"});
 await add("draft","Subject-wise",0,{date:"2026-11-29",subject:"Agriculture"});
 await add("polity","Subject-wise",1,{date:"2026-11-20",subject:"Polity"});
 assert.deepEqual((await listArticles()).map(a=>a.slug),["new","polity","old"]);
 assert.deepEqual((await listArticles({category:"Current Affairs",subject:"Agriculture"})).map(a=>a.slug),["old"]);
 assert.equal(await getArticle("draft"),undefined);
 assert.equal((await getArticle("draft",false))?.slug,"draft");
 const old=await getArticle("old");assert.ok(old);
 assert.equal((await relatedArticles(old))[0].slug,"new");
});
