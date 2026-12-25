import * as Menu from "@radix-ui/react-dropdown-menu"
import { Check, AudioLines, VolumeX, ChevronDown } from "lucide-react"
import type { useRoomAudio } from "./audio"
import styles from "./room.module.css"

const options = { on: "Music & effects", effects: "Effects only", off: "Sound off" }

export function Sound({ audio, welcome = false, onCloseAutoFocus }: {
  audio: ReturnType<typeof useRoomAudio>
  welcome?: boolean
  onCloseAutoFocus?: (event: Event) => void
}) {
  const { mode, setMode } = audio
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={styles.sound} aria-label={mode === "on" ? "Sound on, music and effects" : options[mode]} title={options[mode]}>
        {mode === "on" ? <span className={styles.bars} aria-hidden><i /><i /><i /><i /><i /></span>
          : mode === "effects" ? <AudioLines size={18} /> : <VolumeX size={18} />}
        {welcome && <>{mode === "on" ? "Sound on" : options[mode]}<ChevronDown size={13} /></>}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className={styles.soundMenu} align="end" sideOffset={6} collisionPadding={10} onCloseAutoFocus={onCloseAutoFocus}>
          <Menu.RadioGroup value={mode} onValueChange={value => setMode(value as keyof typeof options)}>
            {Object.entries(options).map(([value, label]) => (
              <Menu.RadioItem key={value} value={value}>{label}<Menu.ItemIndicator><Check size={16} /></Menu.ItemIndicator></Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
