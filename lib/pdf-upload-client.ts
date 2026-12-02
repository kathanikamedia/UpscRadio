// Browser helpers shared by the staff upload forms (mock tests and study materials).
export const SMALL_UPLOAD=4_000_000,MAX_UPLOAD=20_000_000;
// Posts a form to a staff API route and returns its JSON, with plain-English errors.
export async function postStaffForm(endpoint:string,form:FormData){
 const response=await fetch(endpoint,{method:"POST",body:form});
 if(!response.headers.get("content-type")?.includes("application/json"))throw Error(response.status===504?"The server took too long. Try again.":"Your session expired. Sign in again before uploading.");
 const data=await response.json();if(!response.ok)throw Error(data.error||"Could not save. Try again.");return data;
}
// Sends the chosen PDF straight to storage (up to 20 MB), then swaps it in the form for its storage key.
// Small files fall back to travelling with the form if direct upload is not set up.
export async function uploadPdfDirect(endpoint:string,form:FormData,{required=true,missing="Choose the PDF."}:{required?:boolean;missing?:string}={}){
 const file=form.get("pdf");
 if(!(file instanceof File)||!file.size){form.delete("pdf");if(required)throw Error(missing);return;}
 if(file.size>MAX_UPLOAD)throw Error(`The PDF must be under ${MAX_UPLOAD/1_000_000} MB.`);
 try{
  const ask=new FormData();ask.set("action","upload-url");ask.set("exam",String(form.get("exam")));ask.set("size",String(file.size));
  const {key,url}=await postStaffForm(endpoint,ask);
  const put=await fetch(url,{method:"PUT",headers:{"Content-Type":"application/pdf"},body:file});if(!put.ok)throw Error("upload");
  form.delete("pdf");form.set("storage_key",key);
 }catch(error){
  if(file.size<=SMALL_UPLOAD)return;
  throw Error(error instanceof Error&&error.message!=="upload"&&error.message!=="Failed to fetch"?error.message:"Large PDFs could not be sent to storage. The R2 bucket needs a one-time CORS setting (npm run setup:r2-cors). PDFs under 4 MB still work.");
 }
}
