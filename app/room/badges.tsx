"use client"

import { useEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Rotate3D, X } from "lucide-react"
import Image from "next/image"
import { links } from "@/lib/site"
import { roles, type Role } from "./catalog"
import rack from "./objects.module.css"
import styles from "./badges.module.css"

const companies: Record<string, { logo: string; href: string; team?: string } | undefined> = {
  Bree: { logo: "bree", href: "https://www.trybree.com/" },
  "RBC Borealis AI": { logo: "borealis", href: "https://rbcborealis.com/" },
  "Intact Insurance": { logo: "intact", href: "https://www.intact.ca/en" },
  "RBC Amplify": { logo: "rbc", team: "Amplify", href: "https://jobs.rbc.com/ca/en/amplify" },
  "RBC Capital Markets": { logo: "rbccm", href: "https://www.rbccm.com/en/" },
  "RBC Global Equities": { logo: "rbc", team: "Global Equities", href: "https://www.rbccm.com/en/expertise/global-markets/global-equities" },
}

function Logo({ company }: { company: string }) {
  const brand = companies[company]
  if (!brand) return <span className={styles.logo}>{company}</span>
  const { logo, team } = brand
  return (
    <span className={styles.logo}>
      <Image src={`/images/room/companies/${logo}.svg`} unoptimized alt={team ? "RBC" : company} width={200} height={50} />
      {team}
    </span>
  )
}

function Front({ job }: { job: Role }) {
  return (
    <>
      <Logo company={job.company} />
      <span className={styles.band}>
        <Image unoptimized src="/images/rajan.webp" alt="" width={600} height={800} />
      </span>
      <span className={rack.name}>Rajan Chavada</span>
      <span className={rack.position}>{job.role}</span>
      <span className={rack.dates}>{job.dates}</span>
    </>
  )
}

export function RoomBadges({ onFlip }: { onFlip: () => void }) {
  const [view, setView] = useState<{ index: number; back: boolean } | null>(null)
  const opener = useRef<HTMLButtonElement>()
  const flip = useRef<HTMLButtonElement>(null)
  const start = useRef<React.Touch>()
  const job = view && roles[view.index]
  const website = job && companies[job.company]?.href
  const open = !!view

  useEffect(() => {
    if (open) flip.current?.focus()
    else opener.current?.focus()
  }, [open])

  function browse(step: number) {
    if (!view) return
    setView({ ...view, index: (view.index + step + roles.length) % roles.length })
    onFlip()
  }

  return (
    <Dialog.Content className={`${rack.rack} ${styles.rack}`} aria-describedby={undefined}
      data-open={open} onKeyDown={event => {
        if (!open || event.altKey || event.metaKey || event.ctrlKey) return
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault()
          browse(event.key === "ArrowRight" ? 1 : -1)
        }
      }}>
      <header>
        <Dialog.Title className={open ? "sr-only" : undefined}>{job?.company ?? "Pick a badge"}</Dialog.Title>
        {open && <button onClick={() => setView(null)}><ArrowLeft size={17} aria-hidden /> All badges</button>}
        <a href={links.resume} target="_blank" rel="noreferrer">My résumé <ArrowUpRight aria-hidden size={16} /></a>
        <Dialog.Close className={rack.close} aria-label="Close"><X aria-hidden size={21} /></Dialog.Close>
      </header>
      <div className={rack.rail} hidden={open}>
        {roles.map((role, index) => (
          <div className={rack.hook} key={role.company}>
            <button className={rack.badge} data-company={role.company} onClick={event => {
              opener.current = event.currentTarget
              setView({ index, back: true })
              onFlip()
            }}>
              <Front job={role} />
            </button>
          </div>
        ))}
      </div>
      {view && job && (
        <div className={styles.reader} onTouchStart={event => {
          start.current = event.touches.length === 1 ? event.touches[0] : undefined
        }} onTouchEnd={event => {
          if (!start.current) return
          const dx = event.changedTouches[0].clientX - start.current.clientX
          const dy = event.changedTouches[0].clientY - start.current.clientY
          start.current = undefined
          if (Math.abs(dx) > Math.max(45, Math.abs(dy))) browse(dx < 0 ? 1 : -1)
        }}>
          <div className={rack.hook}>
            <article key={job.company} className={`${rack.badge} ${styles.card}`} data-company={job.company} data-back={view.back}>
              <div className={styles.front} aria-hidden={view.back}><Front job={job} /></div>
              <div className={styles.back} aria-hidden={!view.back}>
                <Logo company={job.company} />
                <div className={styles.story} tabIndex={view.back ? 0 : -1} role="region" aria-label={job.company}>
                  <h3>{job.role}</h3>
                  <span className={rack.dates}>{job.dates}</span>
                  <p>{job.summary}</p>
                  <ul>{job.details.map(text => <li key={text}>{text}</li>)}</ul>
                </div>
              </div>
              {website && <a href={website} target="_blank" rel="noreferrer">
                Visit {job.company} <ArrowUpRight size={16} aria-hidden />
              </a>}
            </article>
          </div>
          <div className={styles.controls}>
            <button aria-label="Previous badge" onClick={() => browse(-1)}><ChevronLeft aria-hidden /></button>
            <span aria-live="polite"><span className="sr-only">{job.company}, </span>{view.index + 1} / {roles.length}</span>
            <button aria-label="Next badge" onClick={() => browse(1)}><ChevronRight aria-hidden /></button>
            <button ref={flip} onClick={() => {
              setView({ ...view, back: !view.back })
              onFlip()
            }}><Rotate3D size={18} aria-hidden /> {view.back ? "Flip badge" : "Read details"}</button>
          </div>
        </div>
      )}
    </Dialog.Content>
  )
}
