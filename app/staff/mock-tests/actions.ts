"use server";
import {revalidatePath,revalidateTag} from "next/cache";
import {redirect} from "next/navigation";
import {removeContent} from "@/lib/staff-delete";
import {z} from "zod";
import {requireAdmin} from "@/lib/auth";
import {execute} from "@/lib/db";
import {PUBLIC_CATALOGUE_TAG} from "@/lib/public-catalogue";
import {FREE_MOCK_SLUG} from "@/lib/mock-tests";
const schema=z.object({slug:z.string().regex(/^[a-z0-9-]+$/).max(150),title:z.string().trim().min(2).max(180),summary:z.string().trim().min(10).max(250),price:z.string().regex(/^\d{1,6}(\.\d{1,2})?$/),published:z.string().optional(),purchase_enabled:z.string().optional()});
// Edit a mock test's listing, price and visibility without uploading the PDF again.
export async function saveMockSettings(_state:string,data:FormData){
 const admin=await requireAdmin();const parsed=schema.safeParse(Object.fromEntries(data));if(!parsed.success)return "Check the title, short description (10–250 characters) and price.";const v=parsed.data;
 const price=Math.round(Number(v.price)*100);if(price>0&&price<100)return "Paid tests must cost at least ₹1. Use 0 for a free test.";
 if(v.slug===FREE_MOCK_SLUG&&price!==0)return "The introductory mock must remain free.";
 const row=(await execute({sql:"SELECT extra FROM content WHERE kind='course' AND category='Test Series' AND slug=?",args:[v.slug]})).rows[0];if(!row)return "Test not found.";
 const extra=JSON.parse(String(row.extra));if(v.published&&!extra.question_bank&&v.slug!==FREE_MOCK_SLUG)return "Upload and publish the test questions before showing it on the website.";
 const purchase=v.purchase_enabled==="on";
 await execute({sql:"UPDATE content SET title=?,summary=?,published=?,extra=json_patch(extra,?) WHERE kind='course' AND slug=?",args:[v.title,v.summary,v.published?1:0,JSON.stringify({price_paise:price,purchase_enabled:purchase,sale_enabled:purchase}),v.slug]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[admin.id,`Updated mock test settings ${v.slug}`]});
 revalidateTag(PUBLIC_CATALOGUE_TAG,"max");for(const path of ["/test-series/",`/test-series/${v.slug}/`,"/staff/mock-tests/","/"])revalidatePath(path);
 return "Test settings saved.";
}
// Delete a test. A test someone bought or attempted is archived (hidden, but their results and access stay).
export async function deleteMock(data:FormData){
 const admin=await requireAdmin();const id=Number(data.get("id"));
 const row=(await execute({sql:"SELECT slug FROM content WHERE id=? AND kind='course' AND category='Test Series'",args:[id]})).rows[0];
 if(!row||String(row.slug)===FREE_MOCK_SLUG)return;
 const result=await removeContent(admin.id,"course",id);
 revalidateTag(PUBLIC_CATALOGUE_TAG,"max");for(const path of ["/test-series/",`/test-series/${String(row.slug)}/`,"/staff/mock-tests/","/staff/","/"])revalidatePath(path);
 redirect(`/staff/mock-tests/?removed=${result}`);
}
// Throw away an upload that was never published. A test that was only created for this upload goes with it.
export async function discardMockDraft(data:FormData){
 const admin=await requireAdmin();const book=String(data.get("book")||"");
 const paper=(await execute({sql:"SELECT content_id FROM mock_papers WHERE book=? AND status='draft'",args:[book]})).rows[0];if(!paper)redirect("/staff/mock-tests/");
 const id=Number(paper.content_id);
 await execute({sql:"DELETE FROM mock_papers WHERE book=? AND status='draft'",args:[book]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[admin.id,`Discarded mock upload draft ${book}`]});
 const content=(await execute({sql:"SELECT published,extra,(SELECT COUNT(*) FROM mock_papers WHERE content_id=content.id) AS papers FROM content WHERE id=?",args:[id]})).rows[0];
 if(content&&!Number(content.published)&&!Number(content.papers)&&!JSON.parse(String(content.extra||"{}")).question_bank)await removeContent(admin.id,"course",id);
 revalidatePath("/staff/mock-tests/");redirect("/staff/mock-tests/?removed=discarded");
}
