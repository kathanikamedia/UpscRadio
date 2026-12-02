
import {Localized} from "@/components/localized";
import Link from "next/link";
import { Suspense } from "react";
import { AddToCart } from "./cart";
import { News } from "./news";
import { Papers } from "./papers";
import { latestNews } from "@/lib/news";
import { latestPapers } from "@/lib/upsc";
import { publishedHomePreviews as homePreviews } from "@/lib/public-catalogue";

export async function HomePapers(){return <Localized>{<Papers initial={await latestPapers()}/>}</Localized>;}
async function NewsFeed(){return <Localized>{<News initial={await latestNews()}/>}</Localized>;}
export function HomeResources(){return <Localized>{<section className="home-news-band" aria-labelledby="home-news-title"><h2 id="home-news-title">Latest UPSC news</h2><div className="home-news-grid"><Suspense fallback={<p className="feed-loading" role="status">Loading official updates…</p>}><NewsFeed/></Suspense></div></section>}</Localized>;}
export async function HomeStories(){const stories=await homePreviews("profile",3);return <Localized>{stories.length?<section className="wrap section"><h2>Student stories</h2><div className="grid">{stories.map(s=><article className="card" key={s.id}><h3>{s.title}</h3><p>{s.summary}</p><Link href={"/people/"+s.slug}>Read story ↗</Link></article>)}</div></section>:null}</Localized>;}
