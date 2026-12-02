"use client";
import {Localized} from "@/components/localized";
import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Save} from "lucide-react";
import type {Content} from "@/lib/db";
import {PdfDrop} from "@/components/mock-upload-form";
const SMALL_UPLOAD=4_000_000,MAX_UPLOAD=20_000_000;
const COVERS:[string,string][]=[["","Original cover when available"],["/materials/ap-current-affairs-2026-english.webp","Current Affairs — English"],["/materials/ap-current-affairs-2026-telugu.webp","Current Affairs — Telugu"],["/materials/economy-part-1.jpg","Economy"],["/materials/environment-part-1.jpg","Environment"]];
async function send(form:FormData){
 const response=await fetch("/api/staff/materials/",{method:"POST",body:form});
 if(!response.headers.get("content-type")?.includes("application/json"))throw Error("Your session expired. Sign in again and retry.");
 const data=await response.json();if(!response.ok)throw Error(data.error||"Could not save the material.");return data;
}
// Large PDFs go straight from the browser to storage. Small ones can still travel with the form if that fails.
async function uploadPdf(form:FormData){
 const file=form.get("pdf");if(!(file instanceof File)||!file.size){form.delete("pdf");return;}
 if(file.size>MAX_UPLOAD)throw Error(`The PDF must be under ${MAX_UPLOAD/1_000_000} MB.`);
 try{
  const ask=new FormData();ask.set("action","upload-url");ask.set("exam",String(form.get("exam")));ask.set("size",String(file.size));
  const {key,url}=await send(ask);
  const put=await fetch(url,{method:"PUT",headers:{"Content-Type":"application/pdf"},body:file});if(!put.ok)throw Error("upload");
  form.delete("pdf");form.set("storage_key",key);
 }catch(error){
  if(file.size<=SMALL_UPLOAD)return;
  throw Error(error instanceof Error&&error.message!=="upload"&&error.message!=="Failed to fetch"?error.message:"Large PDFs could not be sent to storage. The R2 bucket needs a one-time CORS setting (npm run setup:r2-cors). PDFs under 4 MB still work.");
 }
}
export function MaterialUploadForm({item}:{item?:Content}){
 const router=useRouter(),[pending,setPending]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
 return <Localized>{<form className="mock-upload-form" onSubmit={async event=>{event.preventDefault();const element=event.currentTarget,data=new FormData(element);setMessage("");setFailed(false);setPending(true);
  try{await uploadPdf(data);const result=await send(data);setMessage(item?"Changes saved.":"Material saved. You can find it in the list above.");if(!item){element.reset();router.replace(`/staff/materials/?saved=${result.slug}`);}router.refresh();}
  catch(error){setFailed(true);setMessage(error instanceof Error?error.message:"Upload failed. Try again.");}finally{setPending(false);}}}>
  <p className="eyebrow">{item?"EDIT STUDY MATERIAL":"NEW STUDY MATERIAL"}</p><h2>{item?item.title:"Upload a study material"}</h2><p>Fields marked <span style={{color:"#d92d20"}}>*</span> are required. Buyers download the PDF from the material’s page.</p>
  <input type="hidden" name="id" value={item?.id||0}/><input type="hidden" name="course_slug" value={String(item?.extra.course_slug||"")}/>
  <fieldset disabled={pending} style={{border:0,padding:0,margin:0}}>
   <h3 className="mock-section">Material details</h3>
   <label><span className="req">Title</span><input name="title" required minLength={2} maxLength={180} defaultValue={item?.title} placeholder="e.g. Indian Economy Part 2"/></label>
   <label><span className="req">Short description</span><textarea name="summary" required minLength={10} maxLength={250} rows={2} defaultValue={item?.summary}/><small>10–250 characters. Shown on the material card.</small></label>
   <label>Full description<textarea name="body" maxLength={50000} rows={5} defaultValue={item?.body}/><small>Optional. Topics covered, number of pages, who it is for.</small></label>
   <div className="mock-form-grid">
    <label><span className="req">Exam</span><select name="exam" defaultValue={String(item?.extra.exam||"APPSC")}>{["UPSC","APPSC","TSPSC"].map(v=><option key={v}>{v}</option>)}</select></label>
    <label><span className="req">Language</span><select name="language" defaultValue={String(item?.extra.language||"English")}>{["English","Telugu","Bilingual"].map(v=><option key={v}>{v}</option>)}</select></label>
    <label style={{gridColumn:"1/-1"}}><span className="req">Subject</span><input name="category" required minLength={2} maxLength={80} defaultValue={item?.category} placeholder="e.g. Economy"/></label>
   </div>
   <h3 className="mock-section">PDF file</h3>
   <PdfDrop required={!item?.extra.storage_key} label={item?.extra.storage_key?"Replace the PDF (optional)":"Study material PDF"}/>
   {item?.extra.storage_key?<small style={{display:"block",marginTop:-6,marginBottom:12}}>Leave empty to keep the current PDF.</small>:null}
   <h3 className="mock-section">Price & visibility</h3>
   <div className="mock-form-grid">
    <label><span className="req">Price in rupees</span><input name="price" type="number" required min="0" max="999999" step="0.01" defaultValue={Number(item?.extra.price_paise??9900)/100}/><small>Use 0 for a free material.</small></label>
    <label>Cover image<select name="cover" defaultValue={String(item?.extra.cover||"")}>{COVERS.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
   </div>
   <input type="hidden" name="published" value="draft"/>
   <label className="mock-check"><input type="checkbox" name="published" value="published" defaultChecked={item?Boolean(item.published):true}/><span>Show on website<small>Untick to keep it as a draft that only admins can see.</small></span></label>
   <label className="mock-check"><input type="checkbox" name="purchase_enabled" defaultChecked={item?.extra.purchase_enabled!==false}/><span>Allow students to buy this PDF</span></label>
   <div className="mock-step-actions"><Link className="mock-link" href="/staff/materials/">Cancel</Link><button className="button" type="submit"><Save size={16}/>{pending?"Uploading and saving…":item?"Save changes":"Save material"}</button></div>
  </fieldset>
  {pending?<p role="status">Please keep this page open while the PDF uploads.</p>:null}
  {message?<p role="status" className={failed?"mock-upload-error":undefined}>{message}</p>:null}
 </form>}</Localized>;
}
