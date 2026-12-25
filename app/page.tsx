import RoomPage from "./room/page"
import { roomMetadata } from "./room/metadata"

export { viewport } from "./room/page"

export const metadata = roomMetadata(
  "/",
  "Rajan Chavada | Builder in Toronto",
  "I build tools for coding agents, write about what I learn, and cook for fun. Explore my projects, read my notebook, or play Night Shift on the second monitor.",
  "room",
)

export default function Home() {
  return <RoomPage searchParams={{}} />
}
