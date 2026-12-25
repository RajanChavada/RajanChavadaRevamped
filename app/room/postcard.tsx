import { useState } from "react"
import Image from "next/image"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowUpRight, Rotate3D, X } from "lucide-react"
import { links } from "@/lib/site"
import type { Place } from "./places"
import styles from "./postcard.module.css"

export function Postcard({ night, enter, onFlip }: { night: boolean; enter: (place: Place) => void; onFlip: () => void }) {
  const [photo, setPhoto] = useState(false)
  return (
    <Dialog.Content className={styles.postcard} aria-describedby={undefined}>
      <Dialog.Title className="sr-only">About Rajan Chavada</Dialog.Title>
      <Dialog.Close className={styles.close} aria-label="Close"><X size={20} /></Dialog.Close>
      <div className={styles.paper} data-photo={photo}>
        <div className={styles.message} aria-hidden={photo}>
          <div className={styles.letter}>
            <h3>Hey, I’m Rajan!</h3>
            <p>I’m a software engineer in Toronto. I study computer science at Western and work on payments at <button onClick={() => enter("work")}>Bree</button>.</p>
            <p>I love it when a side project leaves my laptop. I built <button onClick={() => enter("projects")}>Rosetta</button> because I kept rewriting the same instructions for my coding agents. Then my teammates at RBC Borealis started using it too.</p>
            <p>Away from my laptop, you’ll find me <button onClick={() => enter("kitchen")}>in the kitchen</button>. What’s one dish you think I should learn to make?</p>
            <div className={styles.signed}>Rajan</div>
          </div>
          <div className={styles.address}>
            <div className={styles.postmark}>
              <span>Toronto<br />ON</span>
              <Image src="/images/desk/stamp.webp" width={104} height={104} alt="Canada postage stamp" unoptimized />
            </div>
            <Image className={styles.portrait} src="/images/rajan.webp" alt="Rajan Chavada" width={103} height={137} unoptimized />
            <nav aria-label="Get in touch">
              <a href={links.email}>Write back <ArrowUpRight size={16} /></a>
              <a href={links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>
              <a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16} /></a>
            </nav>
          </div>
        </div>
        <div className={styles.picture} aria-hidden={!photo}>
          <Image src={`/images/toronto-${night ? "night" : "day"}.webp`} width={1920} height={640} alt="The Toronto skyline from across the water" unoptimized />
          <span>Greetings from Toronto</span>
        </div>
      </div>
      <button className={styles.turn} onClick={() => { onFlip(); setPhoto(!photo) }}>
        <Rotate3D size={18} /> {photo ? "Read my note" : "Flip postcard"}
      </button>
    </Dialog.Content>
  )
}
