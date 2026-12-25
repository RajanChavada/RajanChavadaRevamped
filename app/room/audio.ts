"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { Place } from "./places"

const slotSeconds = 1.25
const slots = { enter: 0, open: 1, close: 2, page: 3, folder: 4, badge: 5, flip: 6, serve: 7, agent: 8, light: 9 }
const keyboardStart = Object.keys(slots).length * slotSeconds
const keySeconds = .2
export type RoomCue = keyof typeof slots | "key" | "space" | "backspace" | "upset"
type Mode = "on" | "effects" | "off"
const preference = "room-audio"

function createPlayer() {
  let context: AudioContext
  try {
    context = new AudioContext()
  } catch {
    // Browser audio restrictions must never block entry to the room.
    return
  }
  const controller = new AbortController()
  const { signal } = controller

  async function load(file: string) {
    try {
      const response = await fetch(`/audio/room/${file}`, { signal })
      if (response.ok) return await context.decodeAudioData(await response.arrayBuffer())
    } catch {
      // The room still works offline or if decoding fails.
    }
  }

  function syncVisibility() {
    const change = document.hidden ? context.suspend() : context.resume()
    change.catch(() => {})
  }
  document.addEventListener("visibilitychange", syncVisibility, { signal })

  const effects = load("effects.mp3?v=2")
  // The disappointed chirp occupies the first slot, followed by a five-second frying loop.
  let skillet: ReturnType<typeof load> | undefined
  const panSounds = () => skillet ??= load("sizzle.mp3")
  let music: AudioBufferSourceNode | undefined
  let latest = 0

  return {
    async setMusic(enabled: boolean) {
      if (context.state !== "running" || document.hidden) syncVisibility()
      if (!enabled) {
        if (music?.buffer) music.stop()
        music = undefined
      } else if (!music) {
        const source = context.createBufferSource()
        music = source
        const buffer = await load("lofi.mp3")
        if (!buffer || signal.aborted || source !== music) return
        source.buffer = buffer
        source.loop = true
        source.connect(context.destination)
        source.start()
      }
    },
    sizzle() {
      const source = context.createBufferSource()
      const volume = context.createGain()
      let stopped = false
      void panSounds().then(buffer => {
        if (!buffer || stopped || signal.aborted) return
        source.buffer = buffer
        source.loop = true
        source.loopStart = slotSeconds
        source.loopEnd = slotSeconds + 5
        source.connect(volume).connect(context.destination)
        volume.gain.value = 0
        volume.gain.setTargetAtTime(1, context.currentTime, .025)
        source.start(0, slotSeconds)
      })
      return () => {
        stopped = true
        if (!source.buffer || signal.aborted) return
        volume.gain.setTargetAtTime(0, context.currentTime, .02)
        source.stop(context.currentTime + .1)
      }
    },
    async cue(name: RoomCue) {
      if (context.state !== "running") syncVisibility()
      const id = ++latest
      const buffer = await (name === "upset" ? panSounds() : effects)
      if (!buffer || id !== latest || signal.aborted || document.hidden) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      if (name === "upset") {
        source.start(0, 0, 1)
      } else if (name === "key" || name === "space" || name === "backspace") {
        const key = name === "space" ? 4 : name === "backspace" ? 5 : Math.floor(Math.random() * 4)
        source.playbackRate.value = .96 + Math.random() * .08
        source.start(0, keyboardStart + key * keySeconds, keySeconds)
      } else {
        source.start(0, slots[name] * slotSeconds, slotSeconds)
      }
    },
    close() {
      controller.abort()
      void context.close()
    },
  }
}

export function useRoomAudio(initial: Place | null = null) {
  const [mode, updateMode] = useState<Mode>(initial === "typing" ? "effects" : initial ? "off" : "on")
  const started = useRef(!!initial)
  const player = useRef<ReturnType<typeof createPlayer>>()

  useEffect(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem(preference) } catch {}
    if ((!initial || initial === "typing") && (saved === "off" || saved === "effects")) updateMode(saved)
    if (initial === "typing" && saved !== "off") player.current = createPlayer()
    return () => player.current?.close()
  }, [initial])

  function apply(next: Mode) {
    if (next === "off") {
      player.current?.close()
      player.current = undefined
    } else {
      player.current ??= createPlayer()
      void player.current?.setMusic(next === "on")
    }
  }

  function setMode(next: Mode) {
    updateMode(next)
    if (started.current) apply(next)
    try { localStorage.setItem(preference, next) } catch {}
  }

  function start() {
    started.current = true
    apply(mode)
  }

  const cue = useCallback((name: RoomCue) => { void player.current?.cue(name) }, [])
  const sizzle = useCallback(() => player.current?.sizzle(), [])
  return { mode, setMode, start, cue, sizzle }
}
