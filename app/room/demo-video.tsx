import type { Demo } from "./catalog"

export function DemoVideo({ src, poster, label, autoPlay }: Demo & { autoPlay: boolean }) {
  return (
    <video
      className="w-full rounded-xl bg-black"
      style={{ maxHeight: "52dvh" }}
      controls
      playsInline
      muted
      preload="none"
      autoPlay={autoPlay}
      aria-label={label}
      poster={poster}
      src={src}
    />
  )
}
