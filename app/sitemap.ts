import type { MetadataRoute } from "next"
import { getLocalPosts } from "@/lib/posts"

const siteUrl = "https://chavada.vercel.app"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getLocalPosts()
  return [
    { url: `${siteUrl}/`, priority: 1 },
    { url: `${siteUrl}/room/play`, priority: 0.7 },
    { url: `${siteUrl}/portfolio`, priority: 0.8 },
    { url: `${siteUrl}/about`, priority: 0.9 },
    { url: `${siteUrl}/blog`, priority: 0.8 },
    ...posts.map(({ href, date }) => ({
      url: siteUrl + href,
      lastModified: date,
      priority: 0.6,
    })),
  ]
}
