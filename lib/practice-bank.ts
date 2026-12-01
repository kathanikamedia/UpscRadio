import {execute} from "./db";
import {isAdminViewer} from "./auth";
import {mockStatus,mockEntitled} from "./mock-papers";
export const practiceBooks=["economy-1","economy-2","economy-3","economy-4","environment-1","environment-2","environment-3","current-affairs-english"];
export async function knownPracticeBook(book:string){return practiceBooks.includes(book)||(await mockStatus(book))==="published";}
export async function canDownloadMock(userId:string,book:string){
 // Only the status is needed here; loading the full question bank made every test page slower.
 const status=await mockStatus(book),paper=status?{status}:null;
 if(!practiceBooks.includes(book)&&status!=="published")return false;
 if(await isAdminViewer(userId))return true;
 if(paper&&await mockEntitled(userId,book))return true;
 if(!paper){
  const slug=book.replace(/-(\d)$/,"-part-$1");
  const owned=await execute({sql:"SELECT 1 FROM payments p JOIN content c ON c.id=p.course_id WHERE p.clerk_id=? AND p.status='Paid' AND ((c.kind='course' AND c.category='Test Series' AND json_extract(c.extra,'$.question_bank')=?) OR (c.kind='resource' AND c.slug=?)) LIMIT 1",args:[userId,book,slug]});if(owned.rows.length)return true;
 }
 return false;
}
export async function canPractise(userId:string,book:string){
 if(await canDownloadMock(userId,book))return true;
 if(!await knownPracticeBook(book))return false;
 return isAdminViewer(userId);
}
