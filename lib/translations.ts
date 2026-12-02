export type SiteLanguageCode="en"|"te";
const normal=(text:string)=>text.replace(/\s+/g," ").replace(/[’‘]/g,"'").replace(/…/g,"...").trim();
let normalized:Record<string,string>|undefined,loading:Promise<void>|undefined;
// English visitors never download the Telugu dictionary. SiteLanguage waits for this before showing Telugu.
export function loadTelugu():Promise<void>{return loading??=import("./telugu-dictionary").then(({allTelugu})=>{normalized=Object.assign(Object.create(null),Object.fromEntries(Object.entries(allTelugu()).map(([key,value])=>[normal(key),value])));});}
export const teluguLoaded=()=>normalized!==undefined;
export function translateText(text:string,language:SiteLanguageCode):string{
 if(language!=="te"||!/[a-zA-Z]/.test(text))return text;
 if(text.includes("\n"))return text.split(/(\n+)/).map(part=>part.includes("\n")?part:translateText(part,language)).join("");
 if(!normalized)return text;const key=normal(text),exact=normalized[key];
 const margin=(value:string)=>text.match(/^\s*/)?.[0]+value+(text.match(/\s*$/)?.[0]||"");
 if(exact)return margin(exact);
 const testTitle=key.match(/^(.+?) (Mock Test|PDF)$/);if(testTitle){const base=translateText(testTitle[1],language);if(base!==testTitle[1])return margin(`${base} ${testTitle[2]==="PDF"?"PDF":"మాక్ టెస్ట్"}`);}
 const practiceSummary=key.match(/^(\d+) practice MCQs with answer key and explanations for UPSC and APPSC preparation\.$/);if(practiceSummary)return margin(`UPSC, APPSC సన్నద్ధత కోసం ${practiceSummary[1]} సాధన ప్రశ్నలు, సమాధానాల సూచిక మరియు వివరణలు.`);
 const arrow=key.match(/^([←✓]\s*)?(.+?)(\s*[↗→])$/);if(arrow&&normalized[normal(arrow[2])])return margin((arrow[1]||"")+normalized[normal(arrow[2])]+arrow[3]);
 let match=key.match(/^(\d+)\s+(?:courses?|lessons?|questions?|minutes?|sections?|resources?)$/i);if(match){const unit=key.replace(/^\d+\s+/,"").toLowerCase();return margin(match[1]+" "+(normalized[unit]||unit));}
 match=key.match(/^(\d+)\s+lessons$/);if(match)return margin(match[1]+" పాఠాలు");
 match=key.match(/^Question (\d+)(?: of (\d+))?$/);if(match)return margin(match[2]?`${match[2]} ప్రశ్నల్లో ${match[1]}వ ప్రశ్న`:`ప్రశ్న ${match[1]}`);
 match=key.match(/^(\d+) of (\d+) lessons complete$/);if(match)return margin(`${match[2]} పాఠాల్లో ${match[1]} పూర్తయ్యాయి`);
 match=key.match(/^Cart, (\d+) items?$/);if(match)return margin(`కార్ట్‌లో ${match[1]} అంశాలు`);
 match=key.match(/^(\d+) \/ (\d+) answered$/);if(match)return margin(`${match[2]}లో ${match[1]} సమాధానాలు ఇచ్చారు`);
 match=key.match(/^Programme price: ₹(.+)$/);if(match)return margin(`కోర్సు ధర: ₹${match[1]}`);
 match=key.match(/^(Correct|Incorrect) · ([+−].+)$/);if(match)return margin(`${normalized[match[1]]} · ${match[2]}`);
 match=key.match(/^(.+) progress$/);if(match)return margin(`${translateText(match[1],language)} పురోగతి`);
 match=key.match(/^Your activity:\s*(.+)$/);if(match)return margin(`మీ కార్యాచరణ: ${translateText(match[1],language)}`);
 return text;
}
