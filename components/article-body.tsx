import { MDXRemote } from "next-mdx-remote/rsc"
import remarkGfm from "remark-gfm"

export function ArticleBody({ content }: { content: string }) {
  return <MDXRemote source={content} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
}
