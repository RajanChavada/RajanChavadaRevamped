import RoomPage from "../page"
import { roomMetadata } from "../metadata"

export { viewport } from "../page"

export const metadata = roomMetadata(
  "/room/play",
  "Night Shift | A typing game by Rajan Chavada",
  "Type for 15 or 30 seconds over the Toronto skyline. See your speed and accuracy, then try to beat your best.",
  "night-shift",
)

export default function Play() {
  return <RoomPage searchParams={{ view: "typing" }} />
}
