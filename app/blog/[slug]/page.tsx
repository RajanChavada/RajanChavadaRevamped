import { promises as fs } from "fs"
import path from "path"
import { MDXRemote } from "next-mdx-remote/rsc"
import remarkGfm from "remark-gfm"
import matter from "gray-matter"
import { format } from "date-fns"
import type { Metadata } from "next"
import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import type { MDXComponents } from "mdx/types"

interface BlogPostProps {
  params: Promise<{ slug: string }>
}

interface PostFrontmatter {
  title: string
  description: string
  leadRepeatsDescription: boolean
  date: Date
  author: string
  image?: string
  category?: string
  readTime: string
}

interface Post {
  frontmatter: PostFrontmatter
  content: string
}

const mdxComponents: MDXComponents = {
  img: (props) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...props} />
  ),
}

async function getPost(slug: string): Promise<Post | null> {
  const contentDir = path.join(process.cwd(), "content/blog")
  const filePath = path.join(contentDir, `${slug}.mdx`)

  try {
    const fileContent = await fs.readFile(filePath, "utf-8")
    const { data, content: raw } = matter(fileContent)
    if (data.draft === true) return null
    const content = raw.replace(/^\s*#\s+.+\n+/, "")

    const wordCount = content.split(/\s+/).length
    const readTime = `${Math.ceil(wordCount / 200)} min read`

    let postDate: Date
    if (data.date instanceof Date) {
      postDate = data.date
    } else if (typeof data.date === "string") {
      postDate = new Date(data.date)
    } else {
      postDate = new Date()
    }

    return {
      frontmatter: {
        title: data.title || "Untitled",
        description: data.description || "",
        leadRepeatsDescription: Boolean(data.description) && content.trimStart().startsWith(String(data.description).slice(0, 40)),
        date: postDate,
        author: data.author || "Rajan Chavada",
        image: data.image,
        category: data.category,
        readTime,
      },
      content,
    }
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: BlogPostProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    return { title: "Post not found", robots: { index: false } }
  }

  return {
    alternates: { canonical: `/blog/${slug}` },
    title: post.frontmatter.title,
    description: post.frontmatter.description,
    openGraph: {
      title: post.frontmatter.title,
      description: post.frontmatter.description,
      type: "article",
    },
  }
}

export default async function BlogPostPage({ params }: BlogPostProps) {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    return (
      <main className="min-h-screen">
        <Navigation />
        <div className="flex min-h-[60vh] items-center justify-center px-4">
          <div className="text-center">
            <h1 className="font-display text-3xl text-text-primary">Post not found</h1>
            <Link
              href="/blog"
              className="ink-link mt-4 inline-block font-mono text-[13px]"
            >
              ← back to writing
            </Link>
          </div>
        </div>
        <Footer />
      </main>
    )
  }

  const { frontmatter, content } = post

  return (
    <main className="min-h-screen">
      <Navigation />
      <article id="main" className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link
            href="/blog"
            className="font-mono text-[12.5px] text-text-secondary transition-colors duration-150 hover:text-accent"
          >
            ← writing
          </Link>

          <header className="mt-8 mb-10 border-b-[1.5px] border-border-strong pb-8">
            {frontmatter.category && <p className="mono-label">{frontmatter.category}</p>}
            <h1 className="mt-3 text-[2.6rem] leading-[1.02] sm:text-[3.2rem]">
              {frontmatter.title}
            </h1>
            {frontmatter.description && !frontmatter.leadRepeatsDescription && (
              <p className="mt-3 text-[16px] leading-relaxed text-text-secondary">
                {frontmatter.description}
              </p>
            )}
            <p className="mt-5 font-mono text-[12px] text-text-muted">
              {format(frontmatter.date, "MMMM d, yyyy")} · {frontmatter.readTime}
            </p>
          </header>

          <div className="prose-editorial">
            <MDXRemote
              source={content}
              components={mdxComponents}
              options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
            />
          </div>

          <footer className="mt-16 border-t border-dashed border-border pt-8 text-[14.5px] text-text-secondary">
            <p>
              Questions or feedback? Reach out on{" "}
              <a
                href="https://www.linkedin.com/in/rajan-chavada/"
                target="_blank"
                rel="noopener noreferrer"
                className="ink-link"
              >
                LinkedIn
              </a>{" "}
              or{" "}
              <a
                href="https://github.com/RajanChavada"
                target="_blank"
                rel="noopener noreferrer"
                className="ink-link"
              >
                GitHub
              </a>
              .
            </p>
            <Link href="/blog" className="ink-link mt-6 inline-block font-mono text-[13px]">
              ← all posts
            </Link>
          </footer>
        </div>
      </article>
      <Footer />
    </main>
  )
}
