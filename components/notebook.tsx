import type { ReactElement } from "react"
import { ArrowUpRight } from "lucide-react"
import { getAllPosts } from "@/lib/posts"
import { ArticleBody } from "./article-body"
import { NotebookReader } from "./notebook-reader"

export async function Notebook({ theme, className, children }: {
  theme: "game" | "desk"
  className?: string
  children?: ReactElement
}) {
  const posts = await getAllPosts()
  const entries = [...posts]
    .sort((a, b) => Number(a.external) - Number(b.external))
    .map(post => ({
      title: post.title,
      date: new Date(post.date).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
      source: post.external ? "Medium" : post.readTime,
      body: post.external ? (
        <>
          <p>{post.description}</p>
          <a href={post.href} target="_blank" rel="noreferrer">Read on Medium <ArrowUpRight size={16} aria-hidden /></a>
        </>
      ) : <ArticleBody content={post.content} />,
    }))

  return (
    <NotebookReader entries={entries} theme={theme} className={className}>
      {children}
    </NotebookReader>
  )
}
