export interface Role {
  company: string
  role: string
  dates: string
  summary: string
  details: string[]
}

export const roles: Role[] = [
  {
    company: "Bree",
    role: "Software Engineer Intern",
    dates: "Sep 2026 – now",
    summary:
      "I’m one of two engineers working on the backend at Bree. I handle our weekly releases and keep an eye on payments as each change goes live.",
    details: [
      "I roll out changes in stages so we can catch problems before they reach everyone.",
      "I cut release time from about five minutes to under a minute.",
      "Our slowest 1% of requests got 35% faster.",
    ],
  },
  {
    company: "RBC Borealis AI",
    role: "ML Software Engineer Intern",
    dates: "Jan – Aug 2026",
    summary:
      "I worked with researchers on a model that estimates how much credit someone can handle. We shrank the model from 12 GB to 170 MB.",
    details: [
      "Predictions took 44% less time after we moved the model to NVIDIA Triton.",
      "I gave researchers a one-click setup for experiments that used to take hours to configure.",
      "I showed the lab my side project Rosetta, and other engineers started using it.",
    ],
  },
  {
    company: "Intact Insurance",
    role: "Site Reliability Engineering Intern",
    dates: "Sep – Dec 2025",
    summary:
      "I built tools that let teams set up their own cloud infrastructure without waiting for a support ticket.",
    details: [
      "Reusable network and permission settings cut setup time by 65%.",
      "I worked with a security engineer to automate checks that the team used to run by hand.",
    ],
  },
  {
    company: "RBC Amplify",
    role: "AI Engineer Intern",
    dates: "May – Aug 2025",
    summary:
      "I built a research assistant that reads financial filings and news before a client meeting. Traders cut their prep time from six hours to two.",
    details: [
      "I worked with traders to decide what belonged in each brief.",
      "At 21, I helped file a patent application for the system.",
    ],
  },
  {
    company: "RBC Capital Markets",
    role: "Software Engineer Intern",
    dates: "May – Aug 2024",
    summary:
      "I worked on the screens that more than 100 traders used every day.",
    details: [
      "I built a library of over 30 React components that teams could share.",
      "I helped three trading desks rank news by its likely effect on the market.",
    ],
  },
  {
    company: "RBC Global Equities",
    role: "Software Engineer Intern",
    dates: "May – Aug 2023",
    summary:
      "For my first internship, I replaced a spreadsheet with a tool that helped engineers decide which security issues to fix first.",
    details: [
      "Pulling data from MySQL and Jira automatically cut review time by 40%.",
      "More than 100 engineering teams and three trading desks used it.",
    ],
  },
]

export interface Demo {
  src: string
  poster: string
  label: string
  duration: string
}

export interface Project {
  id: string
  name: string
  line: string
  body: string
  links: { label: string; href: string }[]
  video?: Demo
}

export const projects: Project[] = [
  {
    id: "dowel",
    name: "Dowel",
    line: "Catch conflicts between coding agents",
    body:
      "Two agents can each tell me their code works, then break the build when I put it together. I built Dowel to try the merge in a spare copy and show the right agent what to fix.",
    links: [
      { label: "Try Dowel", href: "https://rajanchavada.github.io/dowel/" },
      { label: "GitHub", href: "https://github.com/RajanChavada/dowel" },
    ],
    video: { src: "/demos/dowel.mp4", poster: "/demos/dowel.jpg", label: "Dowel catches a broken merge", duration: "0:30" },
  },
  {
    id: "neurovn",
    name: "Neurovn",
    line: "Estimate what an agent will cost before it runs",
    body:
      "I asked around the lab and nobody could tell me what our agents cost to run. With Neurovn, I can draw the steps on a canvas, get a price and a time estimate, then compare both with a real run.",
    links: [
      { label: "Open Neurovn", href: "https://neurovn-alpha.vercel.app/" },
      { label: "GitHub", href: "https://github.com/RajanChavada/Neurovn-Alpha" },
      { label: "Python package", href: "https://pypi.org/project/neurovn/" },
    ],
    video: { src: "/demos/neurovn.mp4", poster: "/demos/neurovn.jpg", label: "Estimating a workflow in Neurovn", duration: "1:46" },
  },
  {
    id: "cachelane",
    name: "CacheLane",
    line: "Spend less on repeat requests in Claude Code",
    body:
      "Aditya Tripuraneni and I kept paying to send Claude Code the same context. We built CacheLane to reuse what it can. When it isn't sure, it sends the request through as usual.",
    links: [
      { label: "npm", href: "https://www.npmjs.com/package/cachelane" },
      { label: "GitHub", href: "https://github.com/Aditya-Tripuraneni/CacheLane" },
    ],
    video: { src: "/demos/cachelane.mp4", poster: "/demos/cachelane.jpg", label: "Aditya and me testing CacheLane", duration: "1:54" },
  },
  {
    id: "rosetta",
    name: "Rosetta",
    line: "Write agent rules once and use them in nine editors",
    body:
      "Every time I switched editors, I had to teach the next agent the same project rules. Rosetta translates one set of instructions for tools like Cursor and Claude Code. I pitched it at RBC Borealis and other engineers there started using it.",
    links: [
      { label: "npm", href: "https://www.npmjs.com/package/rosettablueprint" },
      { label: "GitHub", href: "https://github.com/RajanChavada/Rosetta" },
    ],
    video: { src: "/demos/rosetta.mp4", poster: "/demos/rosetta.jpg", label: "Setting up a project with Rosetta", duration: "2:16" },
  },
  {
    id: "rageprompting",
    name: "Rageprompting",
    line: "One prompt, three agents, three jellyfish",
    body:
      "Sometimes it’s easier to point at what I like than to write a perfect prompt. I built Rageprompting so I can give a few agents the same idea and compare what they make. Which jellyfish would you keep?",
    links: [
      { label: "Take the blind test", href: "https://rajanchavada.github.io/rageprompting/" },
      { label: "GitHub", href: "https://github.com/RajanChavada/rageprompting" },
    ],
    video: { src: "/demos/rageprompting.mp4", poster: "/demos/rageprompting.jpg", label: "Three versions of a swimming moon jelly", duration: "0:06" },
  },
  {
    id: "warrantgen",
    name: "Warrantgen",
    line: "Give each agent only the permissions it needs",
    body:
      "An agent that can look up an order doesn't always need to issue refunds. I built Warrantgen to watch a few runs, turn the tool calls into permissions for each step, and generate tests for those limits.",
    links: [
      { label: "Try the example", href: "https://github.com/RajanChavada/warrantgen/tree/main/examples/demo" },
      { label: "GitHub", href: "https://github.com/RajanChavada/warrantgen" },
    ],
  },
  {
    id: "research",
    name: "RBC Amplify",
    line: "A research assistant for traders",
    body:
      "At RBC I built an agent that reads filings and news ahead of client calls. Traders cut their prep time from six hours to two. The system stayed inside the bank, but I wrote about what it was like to file a patent at 21.",
    links: [
      { label: "Read the patent story", href: "https://medium.com/@rajanchavada/i-filed-a-patent-at-21-during-my-internship-heres-what-nobody-tells-you-about-the-process-896278594b53" },
    ],
  },
]

export const demos = projects.filter((project): project is Project & { video: Demo } => !!project.video)

export interface SideBuild {
  name: string
  what: string
  body: string
  href: string
  demo?: string
}

export const sideBuilds: SideBuild[] = [
  {
    name: "Low Tide",
    what: "an underwater radio you can explore and film",
    body: "I put a glowing jellyfish inside an orange radio. Turn the dial to dive underwater, then take a photo or watch the film.",
    href: "https://rajanchavada.github.io/rageprompting/apps/low-tide/",
  },
  {
    name: "Foodprint",
    what: "estimates nutrients from photos of Indian dishes",
    body: "I wanted to see how much a photo of dinner could tell me. Foodprint recognizes more than 20 Indian dishes and uses the portion size to estimate calories, protein, carbs and fat.",
    href: "https://github.com/RajanChavada/foodprint",
  },
  {
    name: "Plyce",
    what: "finds nearby restaurants on iOS",
    body: "Where can we get vegetarian food nearby, within budget, with a wheelchair-accessible entrance? I built Plyce so you can ask for all three at once.",
    href: "https://github.com/RajanChavada/Plyce",
  },
  {
    name: "Badge",
    what: "a 3D map of people to meet at a career fair",
    body: "At UofT Hacks, we kept hearing the same questions at every booth. We built Badge to match people with sponsors and suggest a question based on something they’d actually worked on.",
    href: "https://github.com/RajanChavada/Badge",
    demo: "https://youtu.be/LNbBaZ9Qs3c",
  },
  {
    name: "PhysioPoint",
    what: "measures joint angles with an iPhone camera",
    body: "For the Swift Student Challenge, I built a way to see how far a joint bends during an exercise. PhysioPoint follows your movement with the camera and shows the angle as you move.",
    href: "https://github.com/RajanChavada/PhysioPoint",
    demo: "https://www.youtube.com/watch?v=2WARVVFpDEo",
  },
  {
    name: "NVIDIA alert triage",
    what: "agents that investigate alerts on GPU clusters",
    body: "When an alert fires, what should the person on call check first? I built a prototype where agents read the logs and suggest a next step for a person to approve.",
    href: "https://github.com/RajanChavada/NVIDIA-triage-alerting-poc",
  },
  {
    name: "Chill Bill",
    what: "a personal finance app for Gen Z",
    body: "“How are you feeling?” That’s the first thing our budgeting app asks. We put a little face next to each day’s spending on the calendar so you can spot patterns.",
    href: "https://github.com/RajanChavada/Chill-Bill",
  },
  {
    name: "ASL translator",
    what: "recognizes sign language with a camera, built with Western AI",
    body: "I led a team at Western AI working on American Sign Language recognition. We trained a model to look at a hand in a camera frame and identify the sign.",
    href: "https://github.com/RajanChavada/asl-translator",
  },
]

export const foodProjects = sideBuilds.filter(({ name }) => name === "Foodprint" || name === "Plyce")

export const otherProjects: Project[] = [
  ...projects.filter(project => !project.video),
  ...sideBuilds.map(({ name, what, body, href, demo }) => ({
    id: name,
    name,
    line: what,
    body,
    links: [
      { href, label: href.startsWith("https://github.com/") ? "GitHub" : `Explore ${name}` },
      ...(demo ? [{ href: demo, label: "Demo on YouTube" }] : []),
    ],
  })),
]
