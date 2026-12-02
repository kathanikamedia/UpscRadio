"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {BookOpen, FileText, Newspaper, LayoutDashboard, MessageSquare, Tag} from "lucide-react";
import type {ReactNode} from "react";

function NavItem({href,children}:{href:string;children:ReactNode}){
  const path=usePathname().replace(/\/$/,"");
  const active=path===href.replace(/\/$/,"");
  return <Link href={href} aria-current={active?"page":undefined}>{children}</Link>;
}

export function StaffNavigation({role}:{role:string}){
  const isAdmin=role==="admin";
  return <nav>
        <NavItem href="/staff/"><LayoutDashboard size={16}/>Overview</NavItem>
        {isAdmin ? <><NavItem href="/staff/mock-tests/"><BookOpen size={16}/>Mock tests</NavItem><NavItem href="/staff/materials/"><FileText size={16}/>Study materials</NavItem><NavItem href="/staff/coupons/"><Tag size={16}/>Coupons</NavItem></> : null}
        <NavItem href="/staff/articles/"><Newspaper size={16}/>Blog articles</NavItem>
        {role !== "faculty" ? <NavItem href="/staff/#enquiries"><MessageSquare size={16}/>Enquiries</NavItem> : null}
      </nav>;
}
