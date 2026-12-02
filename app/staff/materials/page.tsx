import {Localized} from "@/components/localized";
import {rupees} from "@/lib/format";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {staffInventory} from "@/lib/db";
import {MaterialUploadForm} from "@/components/material-upload-form";
import {StudyMaterialDetail} from "@/components/study-material-detail";
import {StaffBoard,type BoardCard} from "@/components/staff-board";
import {notDeleted} from "@/lib/staff-delete";
import {deleteMaterial} from "./actions";
import "../mock-tests/uploads.css";
import {redirect} from "next/navigation";
import {MATERIALS_ENABLED} from "@/lib/features";
export const dynamic="force-dynamic";
export const metadata={title:"Manage study materials",robots:{index:false,follow:false}};
const NOTICE:Record<string,string>={deleted:"The study material was deleted.",archived:"This material has buyers, so it was removed from the website but kept for the people who already bought it.",missing:"That material was already removed."};
export default async function Materials({searchParams}:{searchParams:Promise<{edit?:string;preview?:string;removed?:string;saved?:string;new?:string}>}){
 await requireAdmin();if(!MATERIALS_ENABLED)redirect("/staff/");const query=await searchParams,items=(await staffInventory("resource",query.edit,query.preview)).filter(item=>notDeleted(item.extra)),edit=items.find(item=>String(item.id)===query.edit),preview=items.find(item=>String(item.id)===query.preview);
 const showForm=Boolean(edit||query.new);
 const cards:BoardCard[]=items.map(item=>{const price=Number(item.extra.price_paise);return {id:String(item.id),title:item.title,summary:item.summary,live:Boolean(item.published),tags:[String(item.extra.exam||""),item.category,String(item.extra.language||"English")].filter(Boolean),price:rupees(price),meta:item.extra.purchase_enabled===false&&price?"Purchases off":item.extra.storage_key?"PDF":"No PDF yet",
  actions:[{label:"Edit",href:`/staff/materials/?edit=${item.id}#upload`,icon:"edit",primary:true},{label:"Preview",href:`/staff/materials/?preview=${item.id}#preview`,icon:"preview"},...(item.published?[{label:"View",href:`/resources/${item.slug}/`,icon:"view" as const}]:[])],
  remove:{fields:{id:item.id},question:`Delete “${item.title}”? If someone has bought it, it is only hidden from the website and buyers keep their download.`}};});
 return <Localized>{<section className="staff-materials-page"><div className="staff-page"><header className="staff-page-header"><div><p className="eyebrow">MATERIAL MANAGEMENT</p><h1>Study materials</h1><p>Upload a PDF, set its price and show it on the website.</p></div>{showForm?null:<Link className="button" href="/staff/materials/?new=1#upload">+ New study material</Link>}</header>
 {query.removed&&NOTICE[query.removed]?<p className="staff-notice" role="status">{NOTICE[query.removed]}</p>:null}
 {query.saved?<p className="staff-notice" role="status">Study material saved.</p>:null}
 {showForm?<section id="upload" className="staff-panel" style={{scrollMarginTop:110}}><MaterialUploadForm key={edit?.id||"new"} item={edit}/></section>:null}
 <StaffBoard cards={cards} remove={deleteMaterial} noun="study material"/>
 </div>{preview?<div id="preview"><StudyMaterialDetail item={preview} preview/></div>:null}</section>}</Localized>;
}
