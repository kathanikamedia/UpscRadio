"use server";
import {revalidatePath,revalidateTag} from "next/cache";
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
