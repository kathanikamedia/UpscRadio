import {execute,getDatabase} from "./db";
// Deleting from the staff panel. Items someone has paid for (or a test someone has attempted) are archived instead:
// (also a material inside a bundle someone bought) hidden everywhere, but kept so receipts, results and existing buyers' access keep working.
export async function removeContent(actor:string,kind:"resource"|"course",id:number):Promise<"deleted"|"archived"|"missing">{
 if(!Number.isSafeInteger(id)||id<1)return "missing";
 const row=(await execute({sql:"SELECT slug FROM content WHERE id=? AND kind=?",args:[id,kind]})).rows[0];if(!row)return "missing";
 const used=(await execute({sql:`SELECT EXISTS(SELECT 1 FROM payments WHERE course_id=?) OR EXISTS(SELECT 1 FROM exam_attempts a JOIN mock_papers m ON m.book=a.book WHERE m.content_id=?) OR EXISTS(SELECT 1 FROM payments p JOIN content c ON c.id=p.course_id WHERE c.kind='course' AND c.slug=(SELECT json_extract(extra,'$.course_slug') FROM content WHERE id=? AND kind='resource')) AS used`,args:[id,id,id]})).rows[0];
 if(Number(used?.used)){
  await execute({sql:"UPDATE content SET published=0,extra=json_set(extra,'$.deleted',1,'$.purchase_enabled',json('false'),'$.sale_enabled',json('false')) WHERE id=?",args:[id]});
  await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[actor,`Archived ${kind} ${String(row.slug)} (has purchases or attempts)`]});
  return "archived";
 }
 await getDatabase().batch([
  {sql:"DELETE FROM mock_papers WHERE content_id=?",args:[id]},
  {sql:"DELETE FROM saved WHERE content_id=?",args:[id]},
  {sql:"DELETE FROM content WHERE id=?",args:[id]},
  {sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[actor,`Deleted ${kind} ${String(row.slug)}`]},
 ],"write");
 return "deleted";
}
export const notDeleted=(extra:Record<string,unknown>)=>!extra.deleted;
