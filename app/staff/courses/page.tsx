
import {Localized} from "@/components/localized";
import {StaffProgrammes} from "@/components/staff-programmes";
export const metadata={title:"Manage courses",robots:{index:false,follow:false}};
import {redirect} from "next/navigation";
import {COURSES_ENABLED} from "@/lib/features";
export default async function Page({searchParams}:{searchParams:Promise<{edit?:string}>}){if(!COURSES_ENABLED)redirect("/staff/");return <Localized>{<StaffProgrammes editSlug={(await searchParams).edit}/>}</Localized>;}
