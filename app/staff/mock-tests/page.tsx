
import {Localized} from "@/components/localized";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {contents,execute} from "@/lib/db";
import {mockPaper} from "@/lib/mock-papers";
import {MockUploadForm} from "@/components/mock-upload-form";
import {paymentsConfigured} from "@/lib/payments";
import {paymentMode} from "@/lib/payment-policy";
import {FREE_MOCK_SLUG} from "@/lib/mock-tests";
import {ActionForm} from "@/components/action-form";
import {aiExtractionConfigured} from "@/lib/mock-pdf-ai";
import {saveMockSettings} from "./actions";
import "./uploads.css";
export const dynamic="force-dynamic";
export const metadata={title:"Manage mock tests",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{edit?:string;draft?:string;settings?:string}>}){
 await requireAdmin();const query=await searchParams;
 const [all,drafts]=await Promise.all([contents("course",false),execute("SELECT m.book,m.title,c.slug FROM mock_papers m JOIN content c ON c.id=m.content_id WHERE m.status='draft' ORDER BY m.created DESC LIMIT 30")]);
 const tests=all.filter(item=>item.category==="Test Series"),edit=tests.find(t=>t.slug===query.edit),settings=tests.find(t=>t.slug===query.settings),paper=query.draft?await mockPaper(query.draft):null;
 const draft=paper?.status==="draft"?{book:paper.book,questions:paper.questions,metadata:paper.metadata}:undefined;
 return <Localized>{<section className="staff-page"><header className="staff-page-header"><div><p className="eyebrow">TEST MANAGEMENT</p><h1>Mock tests</h1><p>Upload a question paper PDF to create the online test and its PDF download. Scanned papers are read automatically; you check every question before publishing.</p></div><Link className="button" href="/staff/mock-tests/#upload">+ New mock test</Link></header>{drafts.rows.length?<section className="mock-pending-drafts"><h2>Uploads waiting for your check</h2>{drafts.rows.map(row=><Link key={String(row.book)} href={`/staff/mock-tests/?draft=${row.book}#upload`}>{String(row.title)} · Continue checking ↗</Link>)}</section>:null}<div id="upload" style={{scrollMarginTop:110,marginTop:8,marginBottom:32}}><MockUploadForm key={draft?.book||edit?.slug||"new"} existing={edit} draft={draft} aiReady={aiExtractionConfigured()}/></div><h2 style={{marginTop:8}}>Your tests</h2><div className="staff-content-grid">{tests.map(item=><article className="staff-content-card" key={item.id}><span className={item.published?"status-live":"status-draft"}>{item.published?"Published":"Draft"}</span><h2>{item.title}</h2><p>{item.summary}</p><small>{Number(item.extra.question_count)||"—"} questions · PDF included · {Number(item.extra.price_paise)?`₹${Number(item.extra.price_paise)/100}`:"Free"}{item.extra.purchase_enabled===false&&Number(item.extra.price_paise)?" · Purchases off":""}</small><Link href={`/staff/mock-tests/?settings=${item.slug}#settings`}>Edit price & visibility</Link>{item.slug!==FREE_MOCK_SLUG?<Link href={`/staff/mock-tests/?edit=${item.slug}#upload`}>Upload / replace test PDF ↗</Link>:<small>Built-in starter mock · Upload new tests using a different URL name.</small>}{item.published?<Link href={`/test-series/${item.slug}/`}>View test ↗</Link>:null}{item.published&&paymentsConfigured&&paymentMode()==="test"&&item.extra.question_bank&&Number(item.extra.price_paise)>0?<Link href={`/checkout/${item.slug}/`}>Test Razorpay checkout ↗</Link>:null}</article>)}</div>{settings?<section className="card" id="settings" style={{marginTop:28,scrollMarginTop:110}}><h2>Edit {settings.title}</h2><ActionForm key={settings.slug} action={saveMockSettings} label="Save test settings"><input type="hidden" name="slug" value={settings.slug}/><label>Title<input name="title" required minLength={2} maxLength={180} defaultValue={settings.title}/></label><label>Short description<textarea name="summary" required minLength={10} maxLength={250} defaultValue={settings.summary}/></label><label>Price in rupees<input name="price" required inputMode="decimal" pattern="\d{1,6}(\.\d{1,2})?" defaultValue={String(Number(settings.extra.price_paise||0)/100)}/></label><label><input type="checkbox" name="published" defaultChecked={Boolean(settings.published)}/> Show on website</label><label><input type="checkbox" name="purchase_enabled" defaultChecked={settings.extra.purchase_enabled!==false}/> Allow students to buy this test</label></ActionForm><Link href="/staff/mock-tests/">Close</Link></section>:null}</section>}</Localized>;
}
