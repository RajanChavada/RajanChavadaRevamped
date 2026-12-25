import { promises as fs } from "fs"
import path from "path"
import { cache } from "react"
import matter from "gray-matter"
import { mediumPosts } from "@/lib/site"

export interface ListedPost {
  title: string
  description: string
  date: string
  href: string
  external: boolean
  category?: string
  readTime?: string
}

interface LocalPost extends ListedPost {
  external: false
  slug: string
  author: string
  image?: string
  content: string
}

export const getLocalPosts = cache(async () => {
  const directory = path.join(process.cwd(), "content/blog")
  const posts: LocalPost[] = []

  for (const file of await fs.readdir(directory)) {
    if (!file.endsWith(".mdx")) continue
    const raw = await fs.readFile(path.join(directory, file), "utf-8")
    const { data, content: body } = matter(raw)
    if (data.draft === true) continue

    const slug = file.slice(0, -4)
    const content = body.replace(/^\s*#\s+.+\n+/, "")
    posts.push({
      slug,
      content,
      author: data.author || "Rajan Chavada",
      image: data.image,
      title: data.title || "Untitled",
      description: data.description || "",
      date: new Date(data.date).toISOString(),
      href: `/blog/${slug}`,
      external: false,
      category: data.category,
      readTime: `${Math.ceil(content.trim().split(/\s+/).length / 200)} min`,
    })
  }
  return posts
})

export const getAllPosts = cache(async () => {
  const local = await getLocalPosts()
  const localTitles = new Set(local.map((p) => p.title.toLowerCase()))
  const external = mediumPosts
    .filter((p) => !localTitles.has(p.title.toLowerCase()))
    .map((p) => ({
      ...p,
      date: new Date(p.date).toISOString(),
      external: true as const,
      category: "Medium",
    }))

  return [...local, ...external].sort((a, b) => b.date.localeCompare(a.date))
})
