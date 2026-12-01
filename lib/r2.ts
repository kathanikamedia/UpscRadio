import { GetObjectCommand, HeadObjectCommand, PutBucketCorsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class StorageConfigurationError extends Error {
  constructor() { super("R2 is not configured. Add R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY."); }
}

export function storageConfig(env: Record<string, string | undefined> = process.env) {
  const account = env.R2_ACCOUNT_ID?.trim();
  const bucket = env.R2_BUCKET_NAME?.trim();
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  if (!account || !/^[a-f0-9]{32}$/.test(account) || !bucket || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || !accessKeyId || !secretAccessKey) throw new StorageConfigurationError();
  return { bucket, endpoint: `https://${account}.r2.cloudflarestorage.com`, credentials: { accessKeyId, secretAccessKey } };
}

// Callers enforce the relevant course entitlement or completed-attempt check.
export function validStudyMaterialKey(key: string) {
  return key.length <= 512 && /^study-materials\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_() -]+\.pdf$/.test(key);
}

function connection() {
  const { bucket, ...config } = storageConfig();
  return { bucket, client: new S3Client({ ...config, region: "auto", forcePathStyle: true, maxAttempts: 2 }) };
}
export async function uploadStudyPdf(key:string,body:Uint8Array,maxBytes=4_000_000){
 if(!validStudyMaterialKey(key)||!body.length||body.length>maxBytes||Buffer.from(body.subarray(0,5)).toString()!=="%PDF-")throw Error(`Upload a valid PDF under ${Math.round(maxBytes/1_000_000)} MB.`);
 const {bucket,client}=connection();
 try{await client.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:body,ContentType:"application/pdf"}),{abortSignal:AbortSignal.timeout(30000)});}finally{client.destroy();}
}

export async function checkStudyMaterial(key: string) {
  if (!validStudyMaterialKey(key)) throw Error("Invalid study-material object key.");
  const { bucket, client } = connection();
  try {
    const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(10000) });
    if (object.ContentType?.split(";")[0].toLowerCase() !== "application/pdf" || !object.ContentLength) throw Error("Upload a non-empty PDF with application/pdf content type.");
  } finally { client.destroy(); }
}

export async function studyMaterialDownload(key: string,filename?:string) {
  if (!validStudyMaterialKey(key)) throw Error("Invalid study-material object key.");
  if(filename&&!/^[a-zA-Z0-9_() -]{1,160}\.pdf$/.test(filename))throw Error("Invalid download filename.");
  const { bucket, client } = connection();
  try {
    return await getSignedUrl(client, new GetObjectCommand({
      Bucket: bucket, Key: key,
      ResponseContentType: "application/pdf",
      ResponseContentDisposition: `attachment; filename="${filename||key.split("/").at(-1)}"`,
    }), { expiresIn: 60 });
  } finally { client.destroy(); }
}

// Large PDFs go from the admin's browser straight to R2, because Vercel limits request bodies to about 4.5 MB.
// The signed URL fixes the content type and exact byte size, and expires after 10 minutes.
export const MAX_TEST_PDF_BYTES = 20_000_000;
export async function studyPdfUploadUrl(key: string, bytes: number) {
  if (!validStudyMaterialKey(key) || !Number.isSafeInteger(bytes) || bytes < 5 || bytes > MAX_TEST_PDF_BYTES) throw Error(`Choose a PDF under ${MAX_TEST_PDF_BYTES / 1_000_000} MB.`);
  const { bucket, client } = connection();
  try {
    return await getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: "application/pdf", ContentLength: bytes }), { expiresIn: 600 });
  } finally { client.destroy(); }
}

export async function readStudyPdf(key: string, maxBytes = MAX_TEST_PDF_BYTES) {
  if (!validStudyMaterialKey(key)) throw Error("Invalid study-material object key.");
  const { bucket, client } = connection();
  try {
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(30000) });
    if (!object.Body || Number(object.ContentLength || 0) > maxBytes) throw Error(`The PDF must be under ${Math.round(maxBytes / 1_000_000)} MB.`);
    const bytes = await object.Body.transformToByteArray();
    if (bytes.length > maxBytes || Buffer.from(bytes.subarray(0, 5)).toString() !== "%PDF-") throw Error("The uploaded file is not a valid PDF.");
    return bytes;
  } finally { client.destroy(); }
}

// One-time bucket setup so the staff upload form can PUT PDFs directly (run scripts/setup-r2-cors.ts).
export async function allowBrowserUploads(origins: string[]) {
  const { bucket, client } = connection();
  try {
    await client.send(new PutBucketCorsCommand({ Bucket: bucket, CORSConfiguration: { CORSRules: [{ AllowedOrigins: origins, AllowedMethods: ["PUT"], AllowedHeaders: ["content-type"], MaxAgeSeconds: 3600 }] } }));
  } finally { client.destroy(); }
}
