// Reads scanned question papers (no text layer) with Claude, the same way the Group 1 PYQ papers were prepared.
// Each call reads one range of question numbers so a request stays well inside the function time limit.
// The PDF block is prompt-cached, so the later ranges of the same paper cost about a tenth of the first.

import {z} from "zod";
import type {ExamQuestion} from "./exam-model";

export const aiExtractionConfigured=()=>Boolean(process.env.ANTHROPIC_API_KEY?.trim());
export const AI_CHUNK_SIZE=20;
const MODEL="claude-opus-5-5";

const SYSTEM=`You transcribe Indian competitive-exam question papers (UPSC, APPSC, TSPSC) from PDF scans into structured data for an online mock test.
Copy each question and its four options exactly as printed. Only repair line-break hyphenation and obvious scan breaks; never reword, summarise or correct the content.
Keep statement lists, "Match the following" lists and assertion/reason parts inside the question text, one item per line.
Do not solve questions yourself. The correct answer comes only from an answer key printed in the document.`;

const schema={type:"object",additionalProperties:false,required:["questions","answer_key_found"],properties:{
 answer_key_found:{type:"boolean",description:"True if the document contains an answer key."},
 questions:{type:"array",items:{type:"object",additionalProperties:false,required:["number","question","options","answer","needs_figure","note"],properties:{
  number:{type:"integer",description:"Question number as printed in the paper."},
  question:{type:"string",description:"Question text without its number."},
  options:{type:"array",items:{type:"string"},description:"Exactly four options in printed order, without their labels."},
  answer:{type:"integer",description:"0-3 for the option the answer key gives (first option = 0). -1 if there is no key, or the key deletes the question or gives several answers."},
  needs_figure:{type:"boolean",description:"True if the question cannot be answered without a figure, map or diagram."},
  note:{type:"string",description:"Short note for the reviewer (deleted in key, multiple answers, unreadable text, figure). Empty if nothing to report."},
 }}},
}};
const resultSchema=z.object({answer_key_found:z.boolean(),questions:z.array(z.object({number:z.number().int(),question:z.string(),options:z.array(z.string()),answer:z.number().int(),needs_figure:z.boolean(),note:z.string()}))});

export async function extractQuestionRange(pdf:Uint8Array,from:number,to:number,language:string){
 if(!aiExtractionConfigured())throw Error("Automatic reading of scanned PDFs is not set up. Add ANTHROPIC_API_KEY in Vercel, or type the questions in the draft.");
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to-from>=50)throw Error("Invalid question range.");
 const languageRule=language==="Telugu"?"Transcribe the Telugu text.":"If a question is printed in both English and Telugu, transcribe the English version only.";
 const {default:Anthropic}=await import("@anthropic-ai/sdk");
 const client=new Anthropic();
 const stream=client.beta.messages.stream({
  model:MODEL,max_tokens:64000,
  betas:["server-side-fallback-2026-07-01"],fallbacks:"default",
  output_config:{effort:"medium",format:{type:"json_schema",schema}},
  system:SYSTEM,
  messages:[{role:"user",content:[
   {type:"document",source:{type:"base64",media_type:"application/pdf",data:Buffer.from(pdf).toString("base64")},cache_control:{type:"ephemeral"}},
   {type:"text",text:`Transcribe questions numbered ${from} to ${to} (inclusive) from this paper. Leave out any number in that range that the paper does not have. ${languageRule}
If the document has an answer key (often on the last page), use it for "answer"; option labels A/B/C/D or 1/2/3/4 map to 0/1/2/3.`},
  ]}],
 });
 const message=await stream.finalMessage();
 if(message.stop_reason==="refusal")throw Error("The PDF could not be read automatically. Type these questions in the draft.");
 if(message.stop_reason==="max_tokens")throw Error("This range of questions was too long to read in one go. Try again.");
 const text=message.content.flatMap(block=>block.type==="text"?[block.text]:[]).join("");
 const parsed=resultSchema.safeParse(JSON.parse(text));
 if(!parsed.success)throw Error("The automatic reader returned an unexpected format. Try again.");
 const issues:string[]=[],questions:ExamQuestion[]=[];
 for(const q of parsed.data.questions){
  if(q.number<from||q.number>to)continue;
  const options=[0,1,2,3].map(i=>(q.options[i]||"").trim());
  const answer=q.answer>=0&&q.answer<=3?q.answer:-1;
  questions.push({number:q.number,question:q.question.trim(),options,answer,explanation:answer>=0?`Answer key: option (${String.fromCharCode(65+answer)}) — ${options[answer]}`:""});
  if(q.options.length!==4)issues.push(`Question ${q.number}: ${q.options.length} options were found; check them against the PDF.`);
  if(q.needs_figure)issues.push(`Question ${q.number}: needs a figure from the PDF. Remove it or rewrite it as text.`);
  if(q.note.trim())issues.push(`Question ${q.number}: ${q.note.trim()}`);
  if(answer<0&&!q.note.trim())issues.push(`Question ${q.number}: choose the correct answer.`);
 }
 if(!parsed.data.answer_key_found)issues.push(`Questions ${from}–${to}: no answer key was found in the PDF. Choose each correct answer.`);
 return {questions,issues};
}
