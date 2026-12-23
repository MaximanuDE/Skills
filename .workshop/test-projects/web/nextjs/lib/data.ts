import { cacheLife, cacheTag } from "next/cache";

type Post={id:string;slug:string;title:string;cover:string};
const all:Post[]=[{id:"1",slug:"a",title:"A",cover:"/a.png"}];
const db={query:{posts:{findFirst:async(o:{where:(p:Post,h:{eq:(a:string,b:string)=>boolean})=>boolean})=>all.find(p=>o.where(p,{eq:(a,b)=>a===b}))}}};
export const getPosts=async()=>{"use cache";return all};
export async function insertPost(p:{title:string;authorId:string}){return {...p,slug:"a"}}
export async function getSession():Promise<{userId:string}|null>{return {userId:"1"}}
export async function getPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post-${slug}`);
  return db.query.posts.findFirst({ where: (p, { eq }) => eq(p.slug, slug) });
}
