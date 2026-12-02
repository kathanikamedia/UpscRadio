import {Localized} from "@/components/localized";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {staffInventory} from "@/lib/db";
import {MaterialUploadForm} from "@/components/material-upload-form";
import {StudyMaterialDetail} from "@/components/study-material-detail";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {notDeleted} from "@/lib/staff-delete";
import {deleteMaterial} from "./actions";
import "../mock-tests/uploads.css";
export const dynamic="force-dynamic";
export const metadata={title:"Manage study materials",robots:{index:false,follow:false}};
const NOTICE:Record<string,string>={deleted:"The study material was deleted.",archived:"This material has buyers, so it was removed from the website but kept for the people who already bought it.",missing:"That material was already removed."};
export default async function Materials({searchParams}:{searchParams:Promise<{edit?:string;preview?:string;removed?:string;saved?:string}>}){
 await requireAdmin();const query=await searchParams,items=(await staffInventory("resource",query.edit,query.preview)).filter(item=>notDeleted(item.extra)),edit=items.find(item=>String(item.id)===query.edit),preview=items.find(item=>String(item.id)===query.preview);
 return <Localized>{<section className="staff-materials-page"><div className="staff-page"><header className="staff-page-header"><div><p className="eyebrow">MATERIAL MANAGEMENT</p><h1>Study materials</h1><p>Upload a PDF, set its price and show it on the website. Edit or delete any material from its card.</p></div><Link className="button" href="/staff/materials/#upload">+ New study material</Link><a className="button secondary" href="#manage-items">Edit or delete items</a></header>
 {query.removed&&NOTICE[query.removed]?<p className="staff-notice" role="status">{NOTICE[query.removed]}</p>:null}
 <section id="upload" style={{scrollMarginTop:110,margin:"24px 0 32px"}}><MaterialUploadForm key={edit?.id||query.saved||"new"} item={edit}/></section>
 <h2 id="manage-items" style={{marginTop:8}}>Your study materials ({items.length})</h2>
 {items.length?<div className="staff-content-grid">{items.map(item=><article className="staff-content-card" key={item.id}><span className={item.published?"status-live":"status-draft"}>{item.published?"On website":"Draft"}</span><h2>{item.title}</h2><p>{item.summary}</p><small>{item.category} · {String(item.extra.exam||"")} · {String(item.extra.language||"English")} · {Number(item.extra.price_paise)?`₹${Number(item.extra.price_paise)/100}`:"Free"}{item.extra.purchase_enabled===false&&Number(item.extra.price_paise)?" · Purchases off":""}{item.extra.storage_key?"":" · No PDF yet"}</small><div className="staff-card-actions"><Link href={`/staff/materials/?edit=${item.id}#upload`}>Edit</Link><Link href={`/staff/materials/?preview=${item.id}#preview`}>Preview</Link>{item.published?<Link href={`/resources/${item.slug}/`}>View ↗</Link>:null}<ConfirmSubmit action={deleteMaterial} fields={{id:item.id}} question={`Delete “${item.title}”? If someone has bought it, it is only hidden from the website and buyers keep their download.`}/></div></article>)}</div>:<div className="staff-empty"><h2>No study materials yet</h2><p>Use the form above to upload your first PDF.</p></div>}
 </div>{preview?<div id="preview"><StudyMaterialDetail item={preview} preview/></div>:null}</section>}</Localized>;
}
