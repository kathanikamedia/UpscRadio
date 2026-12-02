"use client";
import {Localized} from "@/components/localized";

import Link from "next/link";
import { useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
const links:[string,string][]=[["All mock tests","/test-series/"],["UPSC mock tests","/test-series/?exam=UPSC"],["APPSC mock tests","/test-series/?exam=APPSC"],["TSPSC mock tests","/test-series/?exam=TSPSC"],["Free mock test","/test-series/?price=free"],["Test Series Schedules","/test-series/#test-schedule"],["Previous Year Papers","https://www.upsc.gov.in/examinations/previous-question-papers"]];
export function ShopMenu({onNavigate}:{onNavigate:()=>void}){
 const root=useRef<HTMLDetailsElement>(null);
 function close(){if(root.current)root.current.open=false;onNavigate();}
 useEffect(()=>{function outside(event:PointerEvent){if(root.current&&!root.current.contains(event.target as Node))root.current.open=false;}function escape(event:KeyboardEvent){if(event.key==="Escape"&&root.current?.open){root.current.open=false;root.current.querySelector("summary")?.focus();}}document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};},[]);
 return <Localized>{<details ref={root} className="shop-menu"><summary>Shop <ChevronDown size={13} aria-hidden="true"/></summary><div className="shop-dropdown">{links.map(([label,href])=>{const external=href.startsWith("https:");return <Link key={href} href={href} onClick={close} target={external?"_blank":undefined} rel={external?"noopener noreferrer":undefined}>{label}{external?" ↗":""}</Link>;})}</div></details>}</Localized>;
}
