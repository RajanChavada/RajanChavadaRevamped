import type { Metadata } from "next"

export function roomMetadata(url: string, title: string, description: string, image: string): Metadata {
  const images = [{ url: `/images/room/${image}.jpg`, width: 1200, height: 656, alt: title }]
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images },
    twitter: { title, description, card: "summary_large_image", images, creator: "@RajanChavada" },
  }
}
