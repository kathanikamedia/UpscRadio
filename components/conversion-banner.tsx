
import {Localized} from "@/components/localized";
import Link from "next/link";
import {MATERIALS_ENABLED} from "@/lib/features";
export function ConversionBanner({title="Turn today’s learning into tomorrow’s confidence.",text="Take the next step in your preparation.",secondary=MATERIALS_ENABLED}:{title?:string;text?:string;secondary?:boolean}){return <Localized>{<section className="conversion-banner"><div><p className="eyebrow">YOUR NEXT STEP</p><h2>{title}</h2><p>{text}</p></div><div className="actions"><Link className="button" href="/test-series/">Explore mock tests ↗</Link>{secondary?<Link className="button secondary" href="/resources/">Browse study materials ↗</Link>:null}</div></section>}</Localized>;}
