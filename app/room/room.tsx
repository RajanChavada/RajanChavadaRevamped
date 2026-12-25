"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, ArrowUpRight, Minus, Moon, Plus, RotateCcw, Sun } from "lucide-react"
import { links } from "@/lib/site"
import { PageTurnSound } from "@/components/notebook-reader"
import { Cooking } from "./objects"
import { RoomBadges } from "./badges"
import { RoomProjects } from "./projects"
import { TypingGame } from "./typing"
import { Postcard } from "./postcard"
import { Sound } from "./sound"
import { useRoomAudio } from "./audio"
import { destinations, places, type Place } from "./places"
import type { Reaction, Stage } from "./stage"
import styles from "./room.module.css"

type Visit = { place: Place; fromPostcard?: boolean; phase: "moving" | "open" | "flat" }

const replies = { hungry: "One egg, please!", happy: "Thanks, chef!", upset: "You burnt my egg!" }

function eggHeat(flips: number) {
  return flips < 5 ? 0 : Math.min(1, (flips - 4) / 6)
}

const kitchenNote = (
  <>
    <strong>I love cooking!</strong>{" "}
    <span>I’m always cheffing it up at home and trying new cuisines.</span>{" "}
    <span>Weirdest things I’ve tried? Live octopus and the escargot I had in Paris, France.</span>{" "}
    <span>My favourite thing to make is butternut squash soup with a grilled cheese.</span>
  </>
)

export function Room({ initial, notebook }: { initial: Place | null; notebook: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage>()
  const welcomeScene = useRef<HTMLButtonElement>(null)
  const [welcome, setWelcome] = useState(!initial)
  const [zoom, setZoom] = useState(100)
  const reduced = useReducedMotion()
  const audio = useRoomAudio(initial)
  const { cue, sizzle } = audio
  const lightSwitch = useRef<HTMLButtonElement>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading")
  const [visit, setVisit] = useState<Visit | null>(initial && { place: initial, phase: "moving" })
  const [night, setNight] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [lightError, setLightError] = useState(false)
  const [canReset, setCanReset] = useState(false)
  const [flips, setFlips] = useState(0)
  const [tossing, setTossing] = useState(false)
  const [greeting, setGreeting] = useState<Reaction>()
  const here = visit?.place
  const live = status === "ready" && visit?.phase === "open"
  const heat = eggHeat(flips)
  const burnt = heat === 1
  const cooking = burnt ? "Burnt!" : heat > 0 ? "Sizzling" : undefined
  const sizzling = here === "kitchen" && (live || status === "flat") && heat > 0 && audio.mode !== "off"

  useEffect(() => {
    if (sizzling) return sizzle()
  }, [sizzling, sizzle])

  function arrive() {
    if (!welcome) return
    audio.start()
    cue("enter")
    stage.current?.arrive()
    setWelcome(false)
  }

  const enter = useCallback((place: Place) => {
    cue("open")
    setGreeting(undefined)
    setVisit(last => ({ place, fromPostcard: last?.place === "about", phase: stage.current ? "moving" : "flat" }))
  }, [cue])

  const onGreet = useCallback((reaction: Reaction) => {
    cue(reaction === "upset" ? "upset" : "agent")
    setGreeting(reaction)
  }, [cue])

  useEffect(() => {
    const ctl = new AbortController()
    const { signal } = ctl
    function fallback() {
      if (signal.aborted) return
      ctl.abort()
      stage.current = undefined
      setStatus("flat")
      setZoom(100)
      setCanReset(false)
      setTossing(false)
      setGreeting(undefined)
      setNight(false)
    }
    canvas.current!.addEventListener("webglcontextlost", fallback, { signal })
    import("./stage").then(async ({ createStage }) => {
      if (signal.aborted) return
      const instance = await createStage({
        canvas: canvas.current!, frame: frame.current!, signal,
        welcome: welcomeScene.current,
        onZoom(percent, canReset) {
          setZoom(percent)
          setCanReset(canReset)
          setGreeting(undefined)
        },
        onGreet,
        select(hit) {
          if (hit === "window") lightSwitch.current?.click()
          else enter(hit)
        },
      })
      if (!signal.aborted && instance) {
        stage.current = instance
        setStatus("ready")
      }
    }).catch(fallback)
    return () => {
      ctl.abort()
      stage.current = undefined
    }
  }, [enter, onGreet])

  useEffect(() => {
    if (visit?.phase !== "moving" || status === "loading") return
    const { place } = visit
    if (stage.current) stage.current.go(place, () => setVisit({ ...visit, phase: "open" }))
    else setVisit({ ...visit, phase: "flat" })
  }, [visit, status])

  const leave = useCallback((serve = false) => {
    cue(serve && !burnt ? "serve" : "close")
    setVisit(null)
    if (serve) {
      setFlips(0)
      if (stage.current) stage.current.serve()
      else onGreet(burnt ? "upset" : "happy")
    } else if (visit?.phase !== "flat") stage.current?.go(null)
    if (initial && (window.location.search || window.location.pathname === "/room/play")) {
      window.history.replaceState(window.history.state, "", "/")
    }
    requestAnimationFrame(() => frame.current?.parentElement?.querySelector<HTMLButtonElement>(`[data-link="${here}"]`)?.focus({ preventScroll: true }))
  }, [here, initial, visit?.phase, cue, burnt, onGreet])

  useEffect(() => {
    if (visit?.phase !== "moving") return
    const cancel = (e: KeyboardEvent) => { if (e.key === "Escape") leave() }
    window.addEventListener("keydown", cancel)
    return () => window.removeEventListener("keydown", cancel)
  }, [visit, leave])

  useEffect(() => {
    if (!greeting) return
    const timer = setTimeout(() => setGreeting(undefined), 4600)
    return () => clearTimeout(timer)
  }, [greeting])

  async function toggleLights() {
    if (!stage.current || switching) return
    cue("light")
    setSwitching(true)
    setLightError(false)
    try {
      await stage.current.lights(!night)
      if (stage.current) setNight(!night)
    } catch {
      setLightError(true)
    } finally {
      setSwitching(false)
    }
  }

  function toss() {
    if (tossing) return
    cue("flip")
    if (!stage.current) {
      setFlips(value => value + 1)
      return
    }
    setTossing(true)
    stage.current.flip(eggHeat(flips + 1), () => {
      setFlips(value => value + 1)
      setTossing(false)
    })
  }

  return (
    <main id="main" className={styles.room} data-night={night} data-visiting={!!here}
      data-welcome={welcome} data-zoomed={zoom > 100} data-mode={status}>
      <canvas ref={canvas} aria-hidden className={styles.scene} />
      <AnimatePresence>
        {welcome && <motion.section className={styles.welcome} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }}>
          <div className={styles.hello}>
            <div className={styles.portrait}>
              <Image src="/images/rajan.webp" alt="Rajan Chavada" width={160} height={200} priority />
            </div>
            <h1><span>Hi, I’m </span><strong>Rajan.<svg aria-hidden viewBox="0 0 208 17" fill="none">
              <path pathLength="1" d="M3 14 Q67 2 155 5 Q183 6 203 10" />
            </svg></strong></h1>
            <p>I live in Toronto, build tools for coding agents, and cook for fun.</p>
            <div className={styles.actions}>
              <button className={styles.enter} onClick={arrive}>Enter my room <ArrowUpRight size={19} /></button>
              <Sound audio={audio} welcome />
            </div>
          </div>
          <button ref={welcomeScene} className={styles.welcomeScene} aria-label="Enter from the couch" tabIndex={-1} onClick={arrive}>
            <Image src="/images/room/welcome.webp" alt="" width={1200} height={900} priority unoptimized />
          </button>
        </motion.section>}
      </AnimatePresence>
      <header className={styles.intro}>
        <button className={styles.portrait} onClick={() => enter("about")} aria-label="Open my postcard" aria-haspopup="dialog">
          <Image src="/images/rajan.webp" alt="" width={160} height={200} priority />
        </button>
        <div>
          <h1>Rajan Chavada</h1>
          <p>Builder in Toronto. Usually coding or cooking.</p>
          <nav aria-label="Contact">
            <button data-link="about" onClick={() => enter("about")} aria-haspopup="dialog">About me</button>
            <a href={links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>
            <a href={links.email}>Email <ArrowUpRight /></a>
          </nav>
        </div>
      </header>
      <div className={styles.controls}>
        <Sound audio={audio} />
        {status !== "flat" && <button ref={lightSwitch} aria-label={night ? "Switch to day" : "Switch to night"}
          disabled={switching || status === "loading"} title={night ? "Switch to day" : "Switch to night"} onClick={toggleLights}>
          {night ? <Sun /> : <Moon />}
        </button>}
      </div>

      <div ref={frame} className={styles.frame}>
        <Image className={styles.poster} src="/images/room/preview.webp" alt="" width={1160} height={987} priority unoptimized />
        <nav className={styles.map} aria-label="Explore the room">
          {destinations.map(id => (
            <button key={id} data-link={id} aria-label={id === "typing" ? "Play typing game" : places[id].label} id={id === "projects" ? "builds" : id}
              onClick={() => enter(id)} aria-haspopup="dialog">
              <Image className={styles.object} src={`/images/desk/${places[id].object}.webp`} alt="" width={70} height={70} unoptimized />
              <span>{places[id].label}</span>
              <svg aria-hidden viewBox="0 0 90 44" fill="none">
                <path d="M3 9C34 1 66 10 84 38M70 34L85 39L86 23" />
              </svg>
            </button>
          ))}
        </nav>
        {destinations.map(id => (
          <button key={id} tabIndex={-1} className={styles.pin} data-pin={id}
            aria-label={`Open ${places[id].object}`} onClick={() => enter(id)} />
        ))}
        {status === "ready" && <button className={styles.agent} data-agent aria-label="Say hi to the agent" onClick={() => stage.current?.greet()} />}
        <div aria-live="polite">
          {greeting && <button className={styles.bubble} data-reaction={greeting} onClick={() => enter("kitchen")} aria-haspopup="dialog">
            {replies[greeting]}
          </button>}
        </div>
      </div>
      {status === "ready" && <div className={styles.guide}>
        <span>{lightError ? "Night view couldn’t load" : zoom > 100 ? "Drag to pan" : "Drag to rotate"}</span>
        <div className={styles.zoom} role="group" aria-label="Room view">
          <button aria-label="Zoom out" disabled={zoom <= 100} onClick={() => stage.current?.zoom(1 / 1.35)}><Minus size={17} /></button>
          <button aria-label={`Reset view, ${zoom}%`} title="Reset view (0)" onClick={() => stage.current?.reset()} disabled={!canReset}>
            {canReset && <RotateCcw size={14} />}
            {zoom}%
          </button>
          <button aria-label="Zoom in" disabled={zoom >= 350} onClick={() => stage.current?.zoom(1.35)}><Plus size={17} /></button>
        </div>
        <span className={styles.mouse}>Scroll to zoom</span>
        <span className={styles.touch}>Two fingers to<br />pan or zoom</span>
      </div>}
      <Dialog.Root open={!!visit && visit.phase !== "moving"} onOpenChange={open => { if (!open) leave() }}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} data-view={here} data-live={live}>
            {here === "projects" && <div className={styles.display}><RoomProjects fromPostcard={!!visit?.fromPostcard} onSelect={() => cue("folder")} /></div>}
            {here === "typing" && <TypingGame audio={audio} />}
            {here === "writing" && <PageTurnSound.Provider value={() => cue("page")}>{notebook}</PageTurnSound.Provider>}
            {here === "work" && <RoomBadges onFlip={() => cue("badge")} />}
            {here === "about" && <Postcard night={night} enter={enter} onFlip={() => cue("page")} />}
            {here === "kitchen" && (live ? (
              <Dialog.Content className={styles.kitchen} data-burnt={burnt}>
                <Dialog.Title className="sr-only">Rajan’s kitchen</Dialog.Title>
                <Dialog.Close className={styles.back}><ArrowLeft size={17} /> Back to room</Dialog.Close>
                <Dialog.Description className={styles.note} data-tossing={tossing}>
                  <svg aria-hidden viewBox="0 0 84 48" fill="none" stroke="#493126" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 14c5-5-4-5 1-10m8 9c5-5-4-6 1-11m8 12c5-5-4-5 1-9" stroke="#8d5635" />
                    <path d="M3 23c2 27 39 28 42 0" fill="#fffaf1" />
                    <ellipse cx="24" cy="23" rx="21" ry="6.5" fill="#ffa332" />
                    <path d="M13 23q5-4 19-1t-10 3" stroke="#fff2b6" />
                    <path d="m40 36 22-19 19 15-1 6-39 4z" fill="#ffb72f" />
                    <path d="m40 36 20-22q3-3 6 1l15 17z" fill="#ffdc91" />
                    <path d="m54 28 9-10m-2 10 6-7" stroke="#ad6123" />
                  </svg>
                  {kitchenNote}
                </Dialog.Description>
                <button aria-label="Toss the egg in the pan" tabIndex={-1} className={styles.pan} onClick={toss}>
                  {heat > 0 && <svg aria-hidden className={styles.steam} data-tossing={tossing} viewBox="0 0 200 130" fill="none">
                    <path d="M75 104c16-19-15-26-1-45" />
                    <path d="M99 98c15-22-16-33 2-59" />
                    <path d="M126 108c-14-18 16-28 2-47" />
                    <circle cx="53" cy="109" r="1.5" />
                    <circle cx="145" cy="112" r="2" />
                    <circle cx="133" cy="100" r="1.3" />
                  </svg>}
                </button>
                <div className={styles.cook}>
                  <button onClick={toss}>Flip the egg</button>
                  <output aria-live="polite">
                    {flips > 0 && `${flips} ${flips === 1 ? "flip" : "flips"}!`}
                    {cooking && <small>{cooking}</small>}
                  </output>
                  {flips > 0 && <button className={styles.serve} disabled={tossing} onClick={() => leave(true)}>Serve</button>}
                </div>
                <a className={styles.recipe} href={`${links.email}?subject=A%20recipe%20to%20try`}>Send me a recipe <ArrowUpRight size={16} /></a>
              </Dialog.Content>
            ) : <Cooking egg={{ flips, cooking, toss, serve: () => leave(true) }}>{kitchenNote}</Cooking>)}
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  )
}
