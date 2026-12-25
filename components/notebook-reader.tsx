"use client"

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, ArrowRight, List, X } from "lucide-react"
import styles from "./notebook.module.css"

export const PageTurnSound = createContext<(() => void) | undefined>(undefined)

type Entry = { title: string; date: string; source?: string; body: ReactNode }

type Book = { entries: Entry[]; theme: "desk" | "game"; className?: string }

function Pages({ entries, theme, className }: Book) {
  const playTurn = useContext(PageTurnSound)
  const game = theme === "game"
  const [selected, select] = useState<number | null>(null)
  const index = selected ?? 0
  const entry = entries[index]
  const [page, setPage] = useState(0)
  const [count, setCount] = useState(1)
  const text = useRef<HTMLElement>(null)
  const start = useRef<React.Touch | null>(null)
  const contents = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)

  // Each CSS column is a page. Remeasure when the spread folds down to a single page.
  useLayoutEffect(() => {
    const el = text.current!
    function measure() {
      if (!el.clientWidth) return
      const gap = parseFloat(getComputedStyle(el).columnGap)
      const pages = Math.round((el.scrollWidth + gap) / (el.clientWidth + gap))
      setCount(pages)
      const current = Math.min(page, pages - 1)
      setPage(current)
      el.scrollLeft = current * (el.scrollWidth - el.clientWidth) / Math.max(1, pages - 1)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [selected, page])

  useLayoutEffect(() => {
    if (selected !== null && !contents.current?.clientWidth) back.current?.focus()
  }, [selected])

  function turn(next: number, sheet: number) {
    if (next < 0 || next >= entries.length || sheet < 0) return
    if (next === index && page === sheet && selected !== null) return
    if (next !== index || sheet !== page || !text.current?.clientWidth) playTurn?.()
    const forward = next > index || (next === index && sheet >= page)
    select(next)
    setPage(sheet)
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      text.current?.parentElement?.animate([
        { transform: `rotateY(${forward ? -56 : 40}deg)`, filter: "brightness(.83)" },
        { transform: "rotateY(0)", filter: "brightness(1)" },
      ], { duration: 340, easing: "cubic-bezier(.18,.8,.26,1)" })
    }
  }

  function move(delta: number) {
    if (page + delta >= count) turn(index + 1, 0)
    else if (page + delta < 0) turn(index - 1, Infinity)
    else turn(index, page + delta)
  }

  return (
    <Dialog.Content data-theme={theme} className={`${styles.cover} ${className ?? ""}`}
      data-reading={selected !== null} onKeyDown={event => {
      if (!text.current?.clientWidth || event.altKey || event.metaKey) return
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault()
        move(event.key === "ArrowRight" ? 1 : -1)
      }
    }}>
      <Dialog.Close className={styles.close} aria-label="Close notebook"><X size={18} aria-hidden /></Dialog.Close>
      <div className={styles.contents} ref={contents}>
        <Dialog.Title className={styles.title}>
          {game && <span className="pixel" data-icon="rosetta" aria-hidden />}
          {game ? "Field journal" : "Rajan’s notebook"}
        </Dialog.Title>
        <Dialog.Description className={styles.byline}>Writing by Rajan Chavada</Dialog.Description>
        <ol>
          {entries.map((item, i) => (
            <li key={item.title}>
              <button aria-current={index === i ? "true" : undefined} onClick={() => turn(i, 0)}>
                <span aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                {item.title}
                {item.source === "Medium" && <small>Medium</small>}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <section className={styles.leaf} aria-label="Reader"
        onTouchStart={e => { start.current = e.touches.length === 1 ? e.touches[0] : null }}
        onTouchEnd={e => {
          if (!start.current) return
          const dx = e.changedTouches[0].clientX - start.current.clientX
          const dy = e.changedTouches[0].clientY - start.current.clientY
          if (Math.abs(dx) > Math.max(44, Math.abs(dy))) move(dx < 0 ? 1 : -1)
          start.current = null
        }}>
        <button ref={back} className={styles.back} onClick={() => {
          playTurn?.()
          select(null)
          setPage(0)
          requestAnimationFrame(() => contents.current?.querySelectorAll("button")[index]?.focus())
        }}><List size={16} aria-hidden /> Contents</button>
        <article ref={text} aria-label={entry.title} className={styles.text} onFocus={event => {
          if (event.target === event.currentTarget) return
          const el = event.currentTarget
          const left = event.target.getBoundingClientRect().left - el.getBoundingClientRect().left
          const width = el.clientWidth + parseFloat(getComputedStyle(el).columnGap)
          const next = Math.floor((el.scrollLeft + left + 1) / width)
          if (next !== page) playTurn?.()
          setPage(next)
        }}>
          <p className={styles.byline}>{entry.date} · {entry.source}</p>
          <h2>{entry.title}</h2>
          {entry.body}
        </article>
        <footer>
          <button aria-label="Previous page" aria-disabled={index === 0 && page === 0} onClick={() => move(-1)}>
            <ArrowLeft size={18} aria-hidden /> Previous
          </button>
          <span aria-live="polite" aria-atomic="true">
            <span className="sr-only">{entry.title}, page </span>
            {page + 1} / {count}
          </span>
          <button aria-label="Next page" aria-disabled={index === entries.length - 1 && page + 1 === count} onClick={() => move(1)}>
            Next <ArrowRight size={18} aria-hidden />
          </button>
        </footer>
      </section>
    </Dialog.Content>
  )
}

export function NotebookReader({ children, ...book }: Book & { children?: ReactElement }) {
  if (!children) return <Pages {...book} />

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay}>
          <Pages {...book} />
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
