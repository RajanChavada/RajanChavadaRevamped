import { useEffect, useRef } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { DemoVideo } from "./demo-video"
import { demos, type Project } from "./catalog"
import { Computer } from "./objects"
import styles from "./projects.module.css"

type Notes = { intro?: string; how: string; result: string }

const notes: Record<string, Notes> = {
  dowel: {
    intro: "Two agents can pass their own tests and still break the build when I merge their work.",
    how: "Dowel combines their edits in a temporary copy of the repo and runs the type checker.",
    result: "If a function changes, the agent calling the old version gets the error before the merge.",
  },
  neurovn: {
    intro: "Nobody in the lab could tell me what our agents cost to run. I wanted an estimate first.",
    how: "I draw a workflow, choose a model for each step and compare the estimate with a run recorded in Python.",
    result: "I can see which step cost the most and try a cheaper model there.",
  },
  cachelane: {
    intro: "Aditya Tripuraneni and I kept paying to send Claude Code the same context on every turn.",
    how: "A local proxy puts the parts of a prompt that rarely change first so Claude can reuse them.",
    result: "A report shows the savings for one session or a whole project.",
  },
  rosetta: {
    intro: "Every time I switched editors, I had to teach a new agent the same project rules.",
    how: "Rosetta turns one set of instructions into the files each tool expects, like Cursor rules and CLAUDE.md.",
    result: "It works in nine editors. After I showed it at RBC Borealis, other engineers there started using it.",
  },
  rageprompting: {
    intro: "One prompt, three agents, three jellyfish. Which one swims most convincingly?",
    how: "I hid the labels and put the results side by side. A separate pass checked each one against the brief.",
    result: "The plain prompt won four of six blind picks. The extra instructions helped most with motion design.",
  },
  warrantgen: {
    how: "I grouped recorded calls by agent and step, then generated a signed list of allowed tools and arguments for each one.",
    result: "On one test agent, all 186 permitted calls went through. The rules blocked all six attempts to read private data.",
  },
  research: {
    intro: "I built a research assistant for traders at RBC Amplify. The system stayed inside the bank, so I wrote about the patent process instead.",
    how: "Traders helped pick the questions worth answering before a client call. The agent compiled a brief from company filings and news.",
    result: "Prep fell from six hours to two. At 21, I helped file a patent application for the system.",
  },
  "Low Tide": {
    how: "I built the scene in Three.js. The radio controls the dive, and a camera inside the scene saves the view as a still.",
    result: "You can frame your own underwater shot or sit back and watch the short film.",
  },
  Foodprint: {
    how: "I used YOLOv8 to find dishes in a photo and built a nutrition table for them. A small Python service scales the estimates to the serving size.",
    result: "I can change a portion and see the estimate for the whole meal change with it.",
  },
  Plyce: {
    how: "The app first searches Google Places by cuisine, distance and price. Then it checks individual listings for details like outdoor seating.",
    result: "I can narrow dinner down to places that work for the whole group without opening every listing.",
  },
  Badge: {
    how: "We turned profiles into points on a 3D map. Gemini compared a person’s résumé with each company’s description to suggest an opening question.",
    result: "We won at UofT Hacks in 2026. The demo shows how to go from a dot on the map to a conversation starter.",
  },
  PhysioPoint: {
    how: "I used ARKit to track joints, calculated the angle between them and drew a skeleton over the live view with RealityKit.",
    result: "You see which movement the phone picked up, and your exercise plan stays on the device.",
  },
  "NVIDIA alert triage": {
    how: "I used LangGraph to have two agents look at logs and metrics in parallel. A later step brings their findings together.",
    result: "The prototype turns a simulated alert into a suggested action that the person on call can review.",
  },
  "Chill Bill": {
    how: "We built the calendar in React and TypeScript and ran the spending analysis on Cloudflare Workers.",
    result: "You can look back at how a week felt alongside what you spent, then try a no-spend weekend with friends.",
  },
  "ASL translator": {
    how: "We used MediaPipe to locate points on the hand, then trained and compared classifiers on those points with scikit-learn.",
    result: "Our prototype can suggest a letter from a live camera frame. Continuous conversations are still beyond it.",
  },
}

export function RoomProjects({ fromPostcard, onSelect }: { fromPostcard: boolean; onSelect: () => void }) {
  const reduced = useReducedMotion()
  return (
    <Computer inspector={{
      initial: fromPostcard ? demos.find(project => project.id === "rosetta") : undefined,
      onSelect,
      highlight: <motion.span aria-hidden className={styles.selected} layoutId={reduced ? undefined : "selected-project"}
        transition={{ type: "spring", stiffness: 440, damping: 36 }} />,
      details: project => <motion.aside className={styles.panel} aria-label="Project details"
        initial={reduced ? false : { x: "100%" }} animate={{ x: 0 }} transition={{ duration: .36, ease: [.16, 1, .3, 1] }}>
        <ProjectNotes key={project.id} project={project} />
      </motion.aside>,
    }} />
  )
}

function ProjectNotes({ project }: { project: Project }) {
  const entry = notes[project.id]
  const article = useRef<HTMLElement>(null)
  useEffect(() => { article.current?.focus({ preventScroll: true }) }, [])
  return (
    <article ref={article} className={styles.note} tabIndex={0} aria-label={project.name}>
      <h3>{project.name}</h3>
      <p>{entry?.intro ?? project.body}</p>
      <div className={styles.links}>
        {project.links.map(({ href, label }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={15} aria-hidden /></a>
        ))}
      </div>
      {project.video && <DemoVideo {...project.video} autoPlay />}
      {entry && <>
        <h4>How it works</h4>
        <p>{entry.how}</p>
        <h4>The result</h4>
        <p>{entry.result}</p>
      </>}
    </article>
  )
}
