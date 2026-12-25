"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import * as Dialog from "@radix-ui/react-dialog"
import {
  ArrowLeft, ArrowUpRight, AudioLines, BadgeCheck, ChartCandlestick, ChartNoAxesCombined, Hand, IdCard, LayoutGrid,
  List, MonitorCheck, Play, ScanLine, Soup, Utensils, Wallet, X, type LucideIcon,
} from "lucide-react"
import { DemoVideo } from "./demo-video"
import { links } from "@/lib/site"
import { demos, foodProjects, otherProjects, type Project } from "./catalog"
import styles from "./objects.module.css"

function Close() {
  return <Dialog.Close className={styles.close} aria-label="Close"><X aria-hidden size={21} /></Dialog.Close>
}

function useSelection<T>(initial?: T) {
  const [selected, select] = useState<T | undefined>(initial)
  const opener = useRef<HTMLButtonElement>()
  const back = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (selected) back.current?.focus()
    else opener.current?.focus()
  }, [selected])

  function open(item: T, button: HTMLButtonElement) {
    opener.current = button
    select(item)
  }

  return { selected, open, back, opener, reset: () => select(undefined) }
}

const builds = [...otherProjects, ...demos]
const featured = [...demos, ...otherProjects]
const symbols: Record<string, LucideIcon> = {
  Warrantgen: BadgeCheck,
  "RBC Amplify": ChartNoAxesCombined,
  "Low Tide": AudioLines,
  Foodprint: Soup,
  Plyce: Utensils,
  Badge: IdCard,
  PhysioPoint: ScanLine,
  "NVIDIA alert triage": MonitorCheck,
  "Chill Bill": Wallet,
  "ASL translator": Hand,
}

function Folder({ name }: { name: string }) {
  const Symbol = symbols[name]
  return <span className={styles.folder} aria-hidden>{Symbol && <Symbol />}</span>
}

function ProjectFile({ project }: { project: Project }) {
  const { video, links } = project
  return (
    <article className={styles.preview}>
      {video ? <DemoVideo {...video} autoPlay /> : <Folder name={project.name} />}
      <h3>{project.name}</h3>
      <p>{project.body}</p>
      <div>
        {links.map(({ label, href }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={16} aria-hidden /></a>
        ))}
      </div>
    </article>
  )
}

type Inspector = {
  initial?: Project
  highlight: ReactNode
  details: (project: Project) => ReactNode
  onSelect: () => void
}

export function Computer({ inspector }: { inspector?: Inspector }) {
  const { selected, open, back, opener, reset } = useSelection<Project>(inspector?.initial)
  const [view, setView] = useState<"icons" | "list">("icons")

  // The folder can move several rows down when the details pane narrows the grid.
  useEffect(() => {
    if (selected && inspector) opener.current?.scrollIntoView({ block: "nearest" })
  }, [selected, inspector, opener, view])

  return (
    <Dialog.Content className={styles.computer} data-embedded={!!inspector || undefined} aria-describedby={undefined}
      onEscapeKeyDown={event => {
        if (inspector && selected) {
          event.preventDefault()
          reset()
        }
      }}>
      <div className={styles.lid}>
        <div className={styles.screen} data-split={!!(inspector && selected)}>
          <header>
            <Dialog.Title className={selected ? "sr-only" : undefined}>
              {selected ? selected.name : <><span aria-hidden>&gt;_ </span>Projects ({builds.length})</>}
            </Dialog.Title>
            {selected && (
              <button ref={inspector ? undefined : back} onClick={reset}><ArrowLeft size={18} aria-hidden /> All projects</button>
            )}
            {(!selected || inspector) && (
              <button className={styles.view} onClick={() => setView(view === "icons" ? "list" : "icons")}>
                {view === "icons" ? <><List size={18} aria-hidden /> List</> : <><LayoutGrid size={16} aria-hidden /> Icons</>}
              </button>
            )}
            <Close />
          </header>
          <div className={styles[view]} hidden={!!selected && !inspector}>
            {(inspector ? featured : builds).map(project => (
              <button key={project.name} aria-pressed={inspector && selected === project}
                onClick={event => {
                  if (selected === project) return
                  inspector?.onSelect()
                  open(project, event.currentTarget)
                }}>
                {selected === project && inspector?.highlight}
                {project.video ? (
                  <span className={styles.film}>
                    <Image unoptimized src={project.video.poster} alt="" width={240} height={135} />
                    <span><Play size={11} fill="currentColor" aria-hidden /> {project.video.duration}</span>
                  </span>
                ) : <Folder name={project.name} />}
                <span>
                  {project.name}
                  {view === "list" && <small>{project.line}</small>}
                </span>
              </button>
            ))}
          </div>
          {selected && (inspector ? inspector.details(selected) : <ProjectFile project={selected} />)}
        </div>
      </div>
      <div className={styles.keyboard} aria-hidden />
    </Dialog.Content>
  )
}

type EggGame = {
  flips: number
  cooking?: "Sizzling" | "Burnt!"
  toss: () => void
  serve: () => void
}

export function Cooking({ children, egg }: { children?: ReactNode; egg?: EggGame }) {
  const [count, setCount] = useState(0)
  const flips = egg?.flips ?? count

  return (
    <Dialog.Content className={styles.recipe}>
      <Close />
      <div className={styles.invitation}>
        <div className={styles.toss}>
          <button onClick={egg?.toss ?? (() => setCount(value => value + 1))}>
            <span className={styles.skillet} key={flips} data-toss={flips > 0} data-cooking={egg?.cooking} aria-hidden />
            <span className={styles.prompt}>
              Flip the egg
              <svg aria-hidden viewBox="0 0 80 42" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4q12 32 68 16l-18-8m18 8L60 34" />
              </svg>
            </span>
          </button>
          <output>
            {flips > 0 && `${flips} ${flips === 1 ? "flip" : "flips"}!`}
            {egg?.cooking && <small>{egg.cooking}</small>}
          </output>
          {egg && flips > 0 && <button className={styles.serve} onClick={egg.serve}>Serve</button>}
        </div>
        <Dialog.Title>What should I cook next?</Dialog.Title>
        <Dialog.Description>{children ?? "I’d love to try a dish you make for friends."}</Dialog.Description>
        <a href={`${links.email}?subject=A%20recipe%20to%20try`}>Send me a recipe <ArrowUpRight aria-hidden size={18} /></a>
        <h3>Two food apps I made</h3>
        {foodProjects.map(project => (
          <a key={project.name} href={project.href} target="_blank" rel="noreferrer">
            <span>{project.name} <small>{project.what}</small></span>
            <ArrowUpRight aria-hidden size={17} />
          </a>
        ))}
      </div>
    </Dialog.Content>
  )
}
