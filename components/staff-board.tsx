"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {Search,Pencil,Eye,ExternalLink,FileUp,CreditCard,Inbox} from "lucide-react";
import {ConfirmSubmit} from "@/components/confirm-submit";
// Compact card board for the staff pages: search, status filter, tag pills and a tidy button row on every card.
const ICONS={edit:Pencil,preview:Eye,view:ExternalLink,pdf:FileUp,checkout:CreditCard};
export type BoardAction={label:string;href:string;icon:keyof typeof ICONS;primary?:boolean};
export type BoardCard={id:string;title:string;summary:string;live:boolean;tags:string[];price:string;meta?:string;note?:string;actions:BoardAction[];remove?:{fields:Record<string,string|number>;question:string}};
type Filter="all"|"live"|"draft";
export function StaffBoard({cards,remove,noun}:{cards:BoardCard[];remove?:(data:FormData)=>Promise<void>;noun:string}){
 const [query,setQuery]=useState(""),[filter,setFilter]=useState<Filter>("all");
 const counts={all:cards.length,live:cards.filter(c=>c.live).length,draft:cards.filter(c=>!c.live).length};
 const shown=useMemo(()=>{const q=query.trim().toLowerCase();return cards.filter(c=>(filter==="all"||(filter==="live")===c.live)&&(!q||[c.title,c.summary,...c.tags].join(" ").toLowerCase().includes(q)));},[cards,query,filter]);
 return <div className="board">
  <div className="board-toolbar">
   <label className="board-search"><Search size={16}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${noun}s…`} aria-label={`Search ${noun}s`}/></label>
   <div className="board-filters" role="group" aria-label="Show">{(["all","live","draft"] as Filter[]).map(f=><button key={f} type="button" className={filter===f?"active":""} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==="all"?"All":f==="live"?"On website":"Draft"}<span>{counts[f]}</span></button>)}</div>
  </div>
  {shown.length?<div className="board-grid">{shown.map(card=><article className="board-card" key={card.id}>
   <div className="board-tags"><span className={card.live?"pill pill-live":"pill pill-draft"}>{card.live?"On website":"Draft"}</span>{card.tags.map(tag=><span className="pill" key={tag}>{tag}</span>)}</div>
   <h3 title={card.title}>{card.title}</h3>
   <p>{card.summary}</p>
   <div className="board-meta"><strong>{card.price}</strong>{card.meta?<span>{card.meta}</span>:null}</div>
   {card.note?<small className="board-note">{card.note}</small>:null}
   <div className="board-actions">{card.actions.map(action=>{const Icon=ICONS[action.icon];const external=action.icon==="view"||action.icon==="checkout";return <Link key={action.label} href={action.href} className={action.primary?"board-btn primary":"board-btn"} title={action.label} target={external?"_blank":undefined}><Icon size={15}/><span>{action.label}</span></Link>;})}
    {remove&&card.remove?<ConfirmSubmit action={remove} fields={card.remove.fields} question={card.remove.question} className="board-btn danger" iconOnly/>:null}</div>
  </article>)}</div>:<div className="board-empty"><Inbox size={28}/><strong>{cards.length?`No ${noun}s match`:`No ${noun}s yet`}</strong><span>{cards.length?"Try a different word or filter.":`Click “+ New ${noun}” to add the first one.`}</span></div>}
 </div>;
}
