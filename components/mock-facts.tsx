import {ListChecks,Timer,GraduationCap,Languages,FileDown,PlayCircle,BarChart3} from "lucide-react";
import type {Content} from "@/lib/db";
// Fills the left side of a mock test page: the key facts as tiles, then the three steps a student follows.
export function MockFacts({item}:{item:Pick<Content,"extra">}){
 const questions=Number(item.extra.question_count)||0,minutes=Number(item.extra.duration_minutes)||Math.ceil(questions*1.2);
 const facts:[typeof Timer,string,string][]=[[ListChecks,"Questions",questions?String(questions):"—"],[Timer,"Time allowed",minutes?`${minutes} min`:"—"],[GraduationCap,"Exam",String(item.extra.exam||"UPSC")+(item.extra.year?` · ${String(item.extra.year)}`:"")],[Languages,"Language",String(item.extra.language||"English")]];
 return <div className="mock-facts">
  <div className="mock-facts-grid">{facts.map(([Icon,label,value])=><div className="mock-fact" key={label}><Icon size={18} aria-hidden="true"/><span>{label}</span><strong>{value}</strong></div>)}</div>
  <h2>How it works</h2>
  <ol className="mock-steps-list">
   <li><PlayCircle size={18} aria-hidden="true"/><div><strong>Take the test online</strong><span>A timer runs like the real exam and your answers save as you go.</span></div></li>
   <li><BarChart3 size={18} aria-hidden="true"/><div><strong>See your score</strong><span>Check every answer against the answer key, with explanations where available.</span></div></li>
   <li><FileDown size={18} aria-hidden="true"/><div><strong>Keep the PDF</strong><span>Download the question paper to revise offline whenever you like.</span></div></li>
  </ol>
 </div>;
}
