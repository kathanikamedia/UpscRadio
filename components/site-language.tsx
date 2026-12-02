"use client";
import {createContext,useContext,useEffect,useState,useCallback,useMemo,use,startTransition,type ReactNode} from "react";
import {translateText,loadTelugu,teluguLoaded,type SiteLanguageCode} from "@/lib/translations";
type Language=SiteLanguageCode;
const LanguageContext=createContext({language:"en" as Language,setLanguage:(_language:Language)=>{}});
export function SiteLanguage({children,initialLanguage="en"}:{children:ReactNode;initialLanguage?:Language}){
 const [language,setValue]=useState<Language>(initialLanguage);
 const setLanguage=useCallback((value:Language)=>{if(value==="te")void loadTelugu();startTransition(()=>setValue(value));try{localStorage.setItem("upsc-radio-language",value);}catch{}document.cookie=`upsc-radio-language=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol==="https:"?"; Secure":""}`;},[]);
 useEffect(()=>{try{if(!document.cookie.includes("upsc-radio-language=")&&localStorage.getItem("upsc-radio-language")==="te")setLanguage("te");}catch{}const sync=(event:StorageEvent)=>{if(event.key==="upsc-radio-language")startTransition(()=>setValue(event.newValue==="te"?"te":"en"));};window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);},[setLanguage]);
 useEffect(()=>{document.documentElement.lang=language==="te"?"te":"en-IN";},[language]);
 // Telugu text is fetched the first time it is needed. Switching keeps the current page on screen until it arrives.
 if(language==="te"&&!teluguLoaded())use(loadTelugu());
 const value=useMemo(()=>({language,setLanguage}),[language,setLanguage]);
 return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export const useSiteLanguage=()=>useContext(LanguageContext);
export function LanguageSwitch({compact=false}:{compact?:boolean}={}){const {language,setLanguage}=useSiteLanguage();return <div className={"home-language-switch"+(compact?" is-compact":"")} role="group" data-no-translate aria-label={language==="te"?"వెబ్‌సైట్ భాష":"Website language"}><button type="button" aria-pressed={language==="en"} onClick={()=>setLanguage("en")} title="English">{compact?"EN":"English"}</button><button type="button" aria-pressed={language==="te"} onClick={()=>setLanguage("te")} title="తెలుగు">{compact?"తె":"తెలుగు"}</button></div>;}
export function LocalText({en,te}:{en:string;te:string}){return <>{useSiteLanguage().language==="te"?te:en}</>;}
export function SiteText({children}:{children:string}){return <>{translateText(children,useSiteLanguage().language)}</>;}
export function useTranslation(){const {language}=useSiteLanguage();return {language,t:(text:string)=>translateText(text,language)};}
