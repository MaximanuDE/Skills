import {getPost,getPosts} from "@/lib/data";import {connection} from "next/server";
async function Comments({slug}:{slug:string}){await connection();return <p>{slug}</p>}
// app/blog/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateStaticParams() {
  return (await getPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return { title: post?.title, openGraph: { images: post ? [post.cover] : [] } };
}

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <Suspense fallback={<p>Kommentare laden …</p>}>
        <Comments slug={slug} />
      </Suspense>
    </article>
  );
}
