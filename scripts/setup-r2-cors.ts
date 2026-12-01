// One-time setup: lets the staff "Mock tests" upload form send large PDFs straight to the R2 bucket.
// Usage: node --env-file=.env.local --import tsx scripts/setup-r2-cors.ts [https://upscradio.com ...]
// If the R2 token is not allowed to change bucket settings, add the same rule in the Cloudflare dashboard:
// R2 > your bucket > Settings > CORS policy: AllowedOrigins [your site], AllowedMethods [PUT], AllowedHeaders [content-type].
import {allowBrowserUploads} from "../lib/r2";
const origins=process.argv.slice(2).length?process.argv.slice(2):["https://upscradio.com","https://www.upscradio.com","http://localhost:3000"];
try{
 if(origins.some(origin=>!/^https?:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)))throw Error("Pass site origins such as https://upscradio.com (no paths).");
 await allowBrowserUploads(origins);
 console.log(`R2 now accepts direct PDF uploads from: ${origins.join(", ")}`);
}catch(error){console.error(error instanceof Error?error.message:"Could not update the R2 CORS policy.");process.exitCode=1;}
