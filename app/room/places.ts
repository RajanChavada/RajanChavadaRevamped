export const places = {
  projects: { label: "Projects", object: "laptop", point: [-2.772, 1.486, .864] },
  work: { label: "Work", object: "badge", point: [-.96, .17, 2] },
  writing: { label: "Writing", object: "notebook", point: [.65, .86, 1.62] },
  kitchen: { label: "Kitchen", object: "pan", point: [2.267, 1.396, -2.172] },
  about: { label: "About me", object: "postcard", point: [-2.247, 2.061, -1.446] },
  typing: { label: "Play", object: "monitor", point: [-2.868, 1.679, -.458] },
} as const

export type Place = keyof typeof places
export const destinations = ["projects", "work", "writing", "kitchen", "typing"] as const
