import { useEffect, useLayoutEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { RotateCcw, Trophy, X } from "lucide-react"
import type { useRoomAudio } from "./audio"
import { Sound } from "./sound"
import styles from "./typing.module.css"

const bank = `the and can from into for one why now out how each our about every with after
over on off here when this only could just like much well such last also make want home more
than some part time will sun get new come said first open day where your free any take light
life back again way then in look that small long say too all down as learn give read think
many good know walk see other play it find have start keep work lake blue code robot build
agent meal night cook map street snow toronto train room tower city tea oil rice pan write
bread coffee soup egg cheese butter toast kitchen salt desk lamp tools ship keys window`.split(/\s+/)

function round() {
  const words = [...bank]
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[words[i], words[j]] = [words[j], words[i]]
  }
  return { words, text: "", hits: 0, attempts: 0, deadline: 0 }
}

function bestFor(seconds: number) {
  try { return Number(localStorage.getItem(`night-shift-${seconds}`)) || 0 }
  catch { return 0 }
}

export function TypingGame({ audio }: { audio: ReturnType<typeof useRoomAudio> }) {
  const [game, setGame] = useState(round)
  const [seconds, setSeconds] = useState(15)
  const [left, setLeft] = useState(15)
  const [best, setBest] = useState(() => bestFor(15))
  const screen = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const current = useRef<HTMLSpanElement>(null)
  const { words, text, attempts, hits, deadline } = game
  const typed = text.split(" ")
  const index = typed.length - 1
  const word = (i: number) => words[i % words.length]
  const correct = typed.reduce((n, part, i) => part === word(i) ? n + part.length + Number(i < index) : n, 0)
  const wpm = Math.round((correct / 5) * 60 / Math.max(1, seconds - left))
  const accuracy = Math.round(100 * hits / Math.max(1, attempts))
  const finished = left === 0

  useLayoutEffect(() => {
    const viewport = window.visualViewport
    const panel = screen.current
    if (!viewport || !panel) return
    // On phones the keyboard can cover part of the layout viewport.
    const fit = () => {
      if (viewport.scale !== 1) return
      panel.style.maxHeight = `${viewport.height - 20}px`
      panel.style.translate = `0 ${viewport.offsetTop + (viewport.height - innerHeight) / 2}px`
    }
    fit()
    viewport.addEventListener("resize", fit)
    viewport.addEventListener("scroll", fit)
    return () => {
      viewport.removeEventListener("resize", fit)
      viewport.removeEventListener("scroll", fit)
    }
  }, [])

  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
      setLeft(remaining)
      if (!remaining) clearInterval(timer)
    }, 100)
    return () => clearInterval(timer)
  }, [deadline])

  useEffect(() => {
    if (!finished) return
    if (wpm > best) {
      try { localStorage.setItem(`night-shift-${seconds}`, String(wpm)) }
      catch { /* Private browsing can disable storage. */ }
    }
    audio.cue("agent")
  }, [finished])

  useLayoutEffect(() => {
    const active = current.current
    if (!active) return
    const flow = active.parentElement!
    const follow = () => { flow.scrollTop = active.offsetTop - active.offsetHeight }
    follow()
    const resize = new ResizeObserver(follow)
    resize.observe(flow)
    return () => resize.disconnect()
  }, [index, words, finished])

  function reset(duration: number) {
    setGame(round())
    setSeconds(duration)
    setLeft(duration)
    setBest(bestFor(duration))
    requestAnimationFrame(() => field.current?.focus())
  }

  function type(next: string) {
    const now = performance.now()
    if (deadline && now >= deadline) return
    if (next.length < text.length && text.startsWith(next)) {
      audio.cue("backspace")
      return setGame({ ...game, text: next })
    }
    if (!next.startsWith(text) || next.length !== text.length + 1) return
    const key = next[text.length]
    const part = typed[index]
    if (key === " " && !part) return
    audio.cue(key === " " ? "space" : "key")
    const hit = key === " " ? part === word(index) : key === word(index)[part.length]
    setGame({
      words, text: key !== " " && part.length >= word(index).length + 3 ? text : next,
      attempts: attempts + 1, hits: hits + Number(hit),
      deadline: deadline || now + seconds * 1000,
    })
  }

  return (
    <Dialog.Content className={styles.game} ref={screen} onOpenAutoFocus={e => {
      if (matchMedia("(pointer: fine)").matches) {
        e.preventDefault()
        field.current?.focus()
      }
    }}>
      <div className={styles.screen}>
        <header className={styles.bar}>
          <Dialog.Title>
            <svg aria-hidden viewBox="0 0 16 16" fill="currentColor">
              <path d="M7 1h2v1H7v2H6v4h2v2h4V9h2V7h1v4h-2v2h-2v1H5v-1H3v-2H2V5h1V3h2V2h2zM12 1v2h2v1h-2v2h-1V4H9V3h2V1z" />
            </svg>
            Night Shift
          </Dialog.Title>
          <div className={styles.times} role="group" aria-label="Round length">
            {[15, 30].map(n => <button key={n} aria-pressed={seconds === n} onClick={() => reset(n)}>{n}s</button>)}
          </div>
          <Sound audio={audio} onCloseAutoFocus={event => {
            if (!field.current) return
            event.preventDefault()
            field.current.focus({ preventScroll: true })
          }} />
          <button aria-label="Restart" title="Restart" onClick={() => reset(seconds)}><RotateCcw size={18} /></button>
          <Dialog.Close aria-label="Back to room" title="Back to room"><X size={21} /></Dialog.Close>
        </header>

        <Dialog.Description className="sr-only">
          Type each word, then press space. The timer starts on the first letter.
        </Dialog.Description>
        {finished ? (
          <div className={styles.result}>
            <div role="status">
              <div><strong>{wpm}</strong> wpm</div>
              <div><strong>{accuracy}%</strong> accuracy</div>
              <div><strong>{Math.max(wpm, best)}</strong> {wpm > best ? "new best" : "best"}</div>
            </div>
            <button autoFocus onClick={() => reset(seconds)}><RotateCcw size={16} /> Play again</button>
          </div>
        ) : (
          <div className={styles.board} data-running={!!deadline}>
            <div className={styles.status}>
              <span role="timer">{left}s</span>
              <span className={styles.hint}>Type to start</span>
              <span className={styles.tap}>Tap to type</span>
              <span className={styles.best}>
                {deadline ? <>{wpm} wpm <span>{accuracy}% accuracy</span></> :
                  <><Trophy size={15} /> {best ? `Best ${best} wpm` : "First run"}</>}
              </span>
            </div>
            <div className={styles.flow} aria-hidden>
              {Array.from({ length: index + 36 }, (_, i) => {
                const target = word(i)
                const part = typed[i] ?? ""
                const extra = part.slice(target.length)
                return (
                  <span key={i} ref={i === index ? current : null} data-active={i === index}>
                    {i > index ? target : (target + extra).split("").map((c, j) => (
                      <span key={j} className={j >= target.length || (part[j] !== c && (j < part.length || i < index))
                        ? styles.miss : part[j] ? styles.hit : undefined}>{c}</span>
                    ))}
                    {i === index && <i style={{ left: `${part.length}ch` }} />}
                  </span>
                )
              })}
            </div>
            <input ref={field} value={text} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
              aria-label={`Type ${word(index)}, then ${word(index + 1)}`}
              onSelect={e => e.currentTarget.setSelectionRange(text.length, text.length)}
              onPaste={e => e.preventDefault()} onDrop={e => e.preventDefault()}
              onClick={audio.start} onChange={e => type(e.currentTarget.value)} />
          </div>
        )}

        <div aria-hidden className={styles.city}>
          <svg viewBox="0 0 320 48" preserveAspectRatio="none" fill="currentColor">
            <path fill="#192f50" d="M0 48V28h10v4h3V21h7v3h4v10h12v-6h5v-7h11v6h6V16h8v12h8v-4h9v9h12v-4h6v-8h11v9h3v-4h8v10h11v-5h12v-6h9v4h8v-7h9v-5h7v16h12v-9h9v3h12v6h21V19h5v-4h7v8h6v5h4V12h7v2h4v18h10v-8h12v4h5v-9h8v11h5V17h6v10h8v21z" />
            <path d="M0 48V34h6v-4h8v7h14V26h6v8h8v-4h6v8h14v-5h4v-3h8v9h14V27h6v12h12v-6h12v-2h5v10h23v-7h10v5h8v-9h11v6h8v-8h6v9h3a13 8 0 0 1 26 0h5l2-17h-2v-2h-2v-4h5V8h1V3h1v5h1v6h5v4h-2v2h-2l2 17h5v-6h7v5h5V24h8v10h12v-6h4v-8h7v14h5v-4h7v9h10V25h5v9h8v-4h5v18z" />
            <path fill="#648bc2" d="M16 25h1v2h-1zM31 28h1v2h-1zM60 20h1v2h-1zM60 24h1v2h-1zM64 20h1v2h-1zM107 24h1v2h-1zM151 36h2v1h-2zM174 20h2v1h-2zM224 16h7v1h-7zM258 16h1v2h-1zM276 23h1v2h-1zM304 28h1v2h-1z" />
            <path fill="#f6ba76" d="M44 32h2v1h-2zM64 24h1v2h-1zM91 30h1v2h-1zM169 33h1v2h-1zM227 2h1v1h-1zM241 18h1v2h-1zM276 27h1v2h-1zM310 21h1v2h-1z" />
          </svg>
          <div key={deadline} className={styles.route} style={{ animationDuration: `${seconds}s` }} data-running={!!deadline}
            data-error={!finished && !word(index).startsWith(typed[index])}>
            <svg viewBox="0 0 11 9" fill="currentColor">
              <path fill="#0c172f" d="M1 3h9v4H1z" />
              <path d="M5 0h2v1H6v1H5zM2 2h7v1H2zM1 3h1v4H1V6H0V4h1zM9 3h1v1h1v2h-1v1H9zM2 7h7v1H7v1H4V8H2zM3 4h1v2H3zM7 4h1v2H7z" />
            </svg>
          </div>
        </div>
      </div>
    </Dialog.Content>
  )
}
