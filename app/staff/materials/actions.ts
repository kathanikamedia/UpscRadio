"use server";
import {revalidatePath,revalidateTag} from "next/cache";
import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {execute} from "@/lib/db";
import {PUBLIC_CATALOGUE_TAG} from "@/lib/public-catalogue";
import {removeContent} from "@/lib/staff-delete";
// Delete a study material. One that someone has bought is archived instead, so buyers keep their download.
export async function deleteMaterial(data:FormData){
 const admin=await requireAdmin();const id=Number(data.get("id"));
 const row=(await execute({sql:"SELECT slug FROM content WHERE id=? AND kind='resource'",args:[id]})).rows[0];if(!row)redirect("/staff/materials/");
 const result=await removeContent(admin.id,"resource",id);
 revalidateTag(PUBLIC_CATALOGUE_TAG,{expire:0});for(const path of ["/resources/",`/resources/${String(row.slug)}/`,"/staff/materials/","/staff/","/"])revalidatePath(path);
 redirect(`/staff/materials/?removed=${result}`);
}
