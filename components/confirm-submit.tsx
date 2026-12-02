"use client";
import {Trash2} from "lucide-react";
// A small form that asks for confirmation before running a server action (used for Delete buttons).
export function ConfirmSubmit({action,fields,label="Delete",question,className="staff-delete"}:{action:(data:FormData)=>Promise<void>;fields:Record<string,string|number>;label?:string;question:string;className?:string}){
 return <form action={action} onSubmit={event=>{if(!window.confirm(question))event.preventDefault();}} style={{display:"inline"}}>{Object.entries(fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}<button type="submit" className={className}><Trash2 size={14}/> {label}</button></form>;
}
