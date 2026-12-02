
import {rupees} from "@/lib/format";
import {Localized} from "@/components/localized";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {staffInventory,execute} from "@/lib/db";
import {mockPaper} from "@/lib/mock-papers";
import {MockUploadForm} from "@/components/mock-upload-form";
import {paymentsConfigured} from "@/lib/payments";
import {paymentMode} from "@/lib/payment-policy";
import {FREE_MOCK_SLUG} from "@/lib/mock-tests";
import {ActionForm} from "@/components/action-form";
import {aiExtractionConfigured} from "@/lib/mock-pdf-ai";
import {saveMockSettings,deleteMock,discardMockDraft} from "./actions";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {notDeleted} from "@/lib/staff-delete";
import {StaffBoard,type BoardCard} from "@/components/staff-board";
import "./uploads.css";
export const dynamic="force-dynamic";
export const metadata={title:"Manage mock tests",robots:{index:false,follow:false}};
const NOTICE:Record<string,string>={deleted:"The mock test was deleted.",archived:"This test has buyers or attempts, so it was removed from the website but kept for students who already have it.",discarded:"The unfinished upload was discarded.",missing:"That test was already removed."};
export default async function Page({searchParams}:{searchParams:Promise<{edit?:string;draft?:string;settings?:string;removed?:string;new?:string}>}){
 await requireAdmin();const query=await searchParams;
 const [all,drafts,paper]=await Promise.all([staffInventory("course",query.edit),execute("SELECT m.book,m.title,c.slug FROM mock_papers m JOIN content c ON c.id=m.content_id WHERE m.status='draft' ORDER BY m.created DESC LIMIT 30"),query.draft?mockPaper(query.draft):null]);
 const tests=all.filter(item=>item.category==="Test Series"&&notDeleted(item.extra)),edit=tests.find(t=>t.slug===query.edit),settings=tests.find(t=>t.slug===query.settings);
 const draft=paper?.status==="draft"?{book:paper.book,questions:paper.questions,metadata:paper.metadata}:undefined;
 const showUpload=Boolean(query.new||edit||draft);
 const cards:BoardCard[]=tests.map(item=>{const price=Number(item.extra.price_paise),builtIn=item.slug===FREE_MOCK_SLUG;return {id:String(item.id),title:item.title,summary:item.summary,live:Boolean(item.published),tags:[String(item.extra.exam||""),item.extra.type==="Previous year paper"?"PYQ":"Mock",String(item.extra.language||"")].filter(Boolean),price:rupees(price),meta:`${Number(item.extra.question_count)||"—"} questions${item.extra.purchase_enabled===false&&price?" · Purchases off":""}`,note:builtIn?"Built-in free starter test. It can be hidden but not deleted.":undefined,
  actions:[{label:"Edit",href:`/staff/mock-tests/?settings=${item.slug}#settings`,icon:"edit",primary:true},...(builtIn?[]:[{label:"Replace PDF",href:`/staff/mock-tests/?edit=${item.slug}#upload`,icon:"pdf" as const}]),...(item.published?[{label:"View",href:`/test-series/${item.slug}/`,icon:"view" as const}]:[]),...(item.published&&paymentsConfigured&&paymentMode()==="test"&&item.extra.question_bank&&price>0?[{label:"Test checkout",href:`/checkout/${item.slug}/`,icon:"checkout" as const}]:[])],
  remove:builtIn?undefined:{fields:{id:item.id},question:`Delete “${item.title}”? If someone has bought or attempted it, it is only hidden from the website and their access and results stay.`}};});
 return <Localized>{<section className="staff-page"><header className="staff-page-header"><div><p className="eyebrow">TEST MANAGEMENT</p><h1>Mock tests</h1><p>Upload a question paper PDF to create the online test and its PDF download. You check every question before publishing.</p></div>{showUpload?null:<Link className="button" href="/staff/mock-tests/?new=1#upload">+ New mock test</Link>}</header>
 {query.removed&&NOTICE[query.removed]?<p className="staff-notice" role="status">{NOTICE[query.removed]}</p>:null}
 {drafts.rows.length&&!draft?<section className="mock-pending-drafts"><h2>Uploads waiting for your check</h2>{drafts.rows.map(row=><div className="draft-row" key={String(row.book)}><Link className="board-btn primary" href={`/staff/mock-tests/?draft=${row.book}#upload`}>Continue checking: {String(row.title)}</Link><ConfirmSubmit action={discardMockDraft} fields={{book:String(row.book)}} label="Discard" className="board-btn danger" iconOnly question={`Discard the unfinished upload “${String(row.title)}”? The questions read so far will be lost.`}/></div>)}</section>:null}
 {showUpload?<div id="upload" className="staff-panel" style={{scrollMarginTop:110}}><MockUploadForm key={draft?.book||edit?.slug||"new"} existing={edit} draft={draft} aiReady={aiExtractionConfigured()}/><div className="staff-panel-close"><Link className="mock-link" href="/staff/mock-tests/">Close and go back to the list</Link></div></div>:null}
 {settings?<section className="mock-upload-form staff-panel" id="settings" style={{scrollMarginTop:110}}><p className="eyebrow">EDIT MOCK TEST</p><h2>{settings.title}</h2><ActionForm key={settings.slug} action={saveMockSettings} label="Save changes"><input type="hidden" name="slug" value={settings.slug}/><label><span className="req">Title</span><input name="title" required minLength={2} maxLength={180} defaultValue={settings.title}/></label><label><span className="req">Short description</span><textarea name="summary" rows={2} required minLength={10} maxLength={250} defaultValue={settings.summary}/></label><label><span className="req">Price in rupees</span><input name="price" required inputMode="decimal" pattern="\d{1,6}(\.\d{1,2})?" defaultValue={String(Number(settings.extra.price_paise||0)/100)}/><small>Use 0 for a free test.</small></label><label className="mock-check"><input type="checkbox" name="published" defaultChecked={Boolean(settings.published)}/><span>Show on website</span></label><label className="mock-check"><input type="checkbox" name="purchase_enabled" defaultChecked={settings.extra.purchase_enabled!==false}/><span>Allow students to buy this test</span></label></ActionForm><div className="mock-step-actions"><Link className="mock-link" href="/staff/mock-tests/">Close</Link></div></section>:null}
 <StaffBoard cards={cards} remove={deleteMock} noun="mock test"/>
 </section>}</Localized>;
}
