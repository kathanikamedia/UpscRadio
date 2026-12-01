// Imports the Group 1 previous-year papers prepared in private/pyq/ as Rs 99 test sets.
// Each paper becomes one Test Series product: buying it unlocks the online test and the original PDF.
// Usage: npx tsx scripts/seed-pyq.ts [--hosted] [--write]   (without --write it only validates)
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {getDatabase,initialize,closeDatabase,execute} from "../lib/db";
import {databaseConfig} from "../lib/database-config.mjs";
import {uploadStudyPdf,checkStudyMaterial} from "../lib/r2";
import {validateMockQuestions} from "../lib/mock-pdf-parser";
import {examRules} from "../lib/exam-rules";

type Paper={slug:string;title:string;summary:string;body:string;exam:"APPSC"|"TSPSC";language:"English";year:string;minutes:number;price_paise:number;pdf:string;questions:unknown[]};
const dir="private/pyq";
try{
 const hosted=process.argv.includes("--hosted"),write=process.argv.includes("--write");
 if(hosted&&databaseConfig().url.startsWith("file:"))throw Error("A hosted database is required for --hosted.");
 const files=(await readdir(dir)).filter(name=>name.endsWith(".json")).sort();
 if(!files.length)throw Error(`No papers found in ${dir}.`);
 const papers:{paper:Paper;questions:ReturnType<typeof validateMockQuestions>;pdf:Buffer}[]=[];
 for(const file of files){
  const paper=JSON.parse(await readFile(join(dir,file),"utf8")) as Paper;
  if(!/^[a-z0-9-]+$/.test(paper.slug)||paper.title.length<2||paper.summary.length<10||paper.summary.length>250)throw Error(`${file}: check slug, title and summary.`);
  const questions=validateMockQuestions(paper.questions,paper.questions.length);
  examRules("practice",questions.length,paper.minutes*60);
  const pdf=await readFile(join(dir,"pdfs",paper.pdf));
  if(pdf.subarray(0,5).toString()!=="%PDF-")throw Error(`${file}: the PDF is not valid.`);
  papers.push({paper,questions,pdf});
 }
 if(!write){console.log(`${papers.length} papers validated (${papers.reduce((n,p)=>n+p.questions.length,0)} questions). Dry run only; add --write to upload the PDFs and create the test sets.`);}
 else{
  await initialize();
  for(const {paper,questions,pdf} of papers){
   const key=`study-materials/${paper.exam.toLowerCase()}/pyq/${paper.slug}.pdf`;
   await uploadStudyPdf(key,new Uint8Array(pdf),15_000_000);await checkStudyMaterial(key);
   const existing=(await execute({sql:"SELECT id,category FROM content WHERE kind='course' AND slug=?",args:[paper.slug]})).rows[0];
   if(existing&&existing.category!=="Test Series")throw Error(`${paper.slug}: that URL name is already used by a course.`);
   const book="pyq-"+paper.slug;
   const extra={question_bank:book,question_count:questions.length,exam:paper.exam,language:paper.language,price_paise:paper.price_paise,duration_minutes:paper.minutes,paper_mode:"practice",download_after_attempt:false,purchase_enabled:true,sale_enabled:true,preparation:false,demo:false,pdf_uploaded:true,type:"Previous year paper",subject:"Previous year paper (PYQ)",year:paper.year,stage:"Prelims",groups:"Group 1"};
   const metadata={title:paper.title,summary:paper.summary,body:paper.body,exam:paper.exam,language:paper.language,price:paper.price_paise,minutes:paper.minutes,expected:questions.length,mode:"practice"};
   const tx=await getDatabase().transaction("write");
   try{
    await tx.execute({sql:"INSERT INTO content(kind,slug,title,summary,body,category,published,extra) VALUES ('course',?,?,?,?,'Test Series',1,?) ON CONFLICT(kind,slug) DO UPDATE SET title=excluded.title,summary=excluded.summary,body=excluded.body,published=1,extra=json_patch(content.extra,excluded.extra)",args:[paper.slug,paper.title,paper.summary,paper.body,JSON.stringify(extra)]});
    const id=Number((await tx.execute({sql:"SELECT id FROM content WHERE kind='course' AND slug=?",args:[paper.slug]})).rows[0].id);
    await tx.execute({sql:"INSERT INTO mock_papers(book,content_id,title,storage_key,questions,seconds,metadata,status) VALUES (?,?,?,?,?,?,?,'published') ON CONFLICT(book) DO UPDATE SET title=excluded.title,storage_key=excluded.storage_key,questions=excluded.questions,seconds=excluded.seconds,metadata=excluded.metadata,status='published'",args:[book,id,paper.title,key,JSON.stringify(questions),paper.minutes*60,JSON.stringify(metadata)]});
    await tx.execute({sql:"INSERT INTO audit(actor,action) VALUES ('script',?)",args:[`Imported previous-year paper ${book}`]});
    await tx.commit();
   }catch(error){await tx.rollback();throw error;}finally{tx.close();}
   console.log(`Imported ${paper.title} (${questions.length} questions).`);
  }
  console.log(`Done: ${papers.length} previous-year test sets on the ${hosted?"hosted":"configured"} database. Existing student attempts and payments were not changed.`);
 }
}catch(error){console.error(error instanceof Error?error.message:"Import failed.");process.exitCode=1;}finally{closeDatabase();}
