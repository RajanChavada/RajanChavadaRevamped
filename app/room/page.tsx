import type { Metadata } from "next"
import { Notebook } from "@/components/notebook"
import { Room } from "./room"

export const metadata: Metadata = {
  title: "Rajan’s room",
  description: "Explore my room in Toronto. Try my projects on the laptop, read the notebook, or flip an egg in the kitchen.",
  robots: { index: false, follow: false },
}

export const viewport = { themeColor: "#faf7ef" }

export default function RoomPage({ searchParams }: { searchParams: { view?: string } }) {
  const { view } = searchParams
  const initial = view === "work" || view === "projects" || view === "about" || view === "typing" ? view : null

  return <Room initial={initial} notebook={<Notebook theme="desk" />} />
}
