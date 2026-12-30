import { published } from "@/lib/drafts"

/**
 * The jungle fundamentals, shared by the homepage and /fundamentals. The advice is Caleb's, except entries marked
 * `draft`: generic write-ups waiting for his own take, which never show on the live site (see SHOW_DRAFTS).
 * Game numbers are from Riot's patch notes (26.1 set the current Smite damage, pet stages and spawn times),
 * and were last checked on the patch below. Text between ** marks is highlighted, so a skim still gets the point.
 */
export const CHECKED_ON = "26.24"

export interface Pet {
  itemId: string
  name: string
  perk: string
  effect: string
  goodFor: string
  /** The pet's color in the game. */
  color: string
}

export const pets: Pet[] = [
  {
    itemId: "1101",
    name: "Scorchclaw",
    perk: "Burn and slow",
    effect: "Every so often, your next attack or ability **burns and slows** enemies. Killing a large monster readies it right away.",
    goodFor: "**catching people** who try to walk away from your gank.",
    color: "#DD2E2E",
  },
  {
    itemId: "1102",
    name: "Gustwalker",
    perk: "Move speed",
    effect: "You **speed up in brush**, and even more after killing a large monster.",
    goodFor: "**getting around the map** and reaching lanes first.",
    color: "#38A8E8",
  },
  {
    itemId: "1103",
    name: "Mosstomper",
    perk: "Shield",
    effect: "You get a **shield** while out of combat, and after killing a large monster.",
    goodFor: "**going in first** and taking the opening hit.",
    color: "#1CA935",
  },
]

export interface Rule {
  id: "farm" | "second-crab" | "smite"
  title: string
  /** Shown on the homepage and on /fundamentals. */
  body: string[]
  /** Extra detail, only on /fundamentals. */
  more?: string[]
}

export const rules: Rule[] = [
  {
    id: "farm",
    title: "Farm 70%, help 30%",
    body: [
      "Spend about **70% of your time on camps** and **30% helping your lanes**: ganking, counterganking, and pushing a wave when your laner can't find a recall.",
      "Only the jungler can do those things, so they matter. But **put farm first**. It keeps your **tempo** fast, and your **XP and power** growing all game.",
    ],
  },
  {
    id: "second-crab",
    title: "Win the second crab",
    body: [
      "The **second scuttle crab** often decides which jungler **hits level 6 first**. Whoever gets it can fight with an ultimate the other one doesn't have, and it snowballs from there.",
      "It lands at the end of your second full clear, when most junglers look at **Drake**. That makes it perhaps **the most important moment of the game** for a jungler, so set up for it.",
    ],
  },
  {
    id: "smite",
    title: "1,000 Smite by 5:30",
    body: [
      "Reach **44 CS by about 5:30** and your Smite goes from **600 to 1,000 damage**, right before the second crab fight.",
      "It matters just as much on **Drake**. If the enemy jungler is still on 600, you can take it with **400 more health left**.",
    ],
    more: [
      "Why 44? That's **11 camps**, counting the crab, and each one feeds your pet a **treat**. Your pet also stores a **bonus treat every 60 seconds** and eats it with your next camp. Together they reach the **15** it needs to evolve.",
    ],
  },
]

export interface SmiteStage {
  damage: number
  treats: number
  name: string
}

export const smiteStages: SmiteStage[] = [
  { damage: 600, treats: 0, name: "Smite" },
  { damage: 1000, treats: 15, name: "Unleashed Smite" },
  { damage: 1400, treats: 35, name: "Primal Smite" },
]

export interface Moment {
  /** Seconds into the game. */
  at: number
  time: string
  title: string
  detail: string
}

export const opening: Moment[] = [
  { at: 55, time: "0:55", title: "First camps", detail: "Buffs, wolves and raptors spawn. Gromp and krugs follow at 1:07." },
  { at: 175, time: "2:55", title: "First crabs", detail: "One spawns in each river." },
  { at: 300, time: "5:00", title: "Drake", detail: "The first one spawns." },
  { at: 330, time: "5:30", title: "1,000 Smite", detail: "At **44 CS**, your pet evolves." },
  { at: 345, time: "About 5:45", title: "Second crab", detail: "Just one, 2:30 after both first crabs die." },
]

export interface Option {
  title: string
  when: string
  /** Riot's splash art for the monster (from the League of Legends Wiki). Two pieces sit side by side. */
  art: { src: string; alt: string; position: string }[]
}

export const crabOptions: Option[] = [
  {
    title: "Take the crab",
    when: "You **hit level 6 first**, and can fight with an **ultimate** the enemy jungler doesn't have.",
    art: [{ src: "/monsters/scuttle.webp", alt: "Rift Scuttler", position: "50% 50%" }],
  },
  {
    title: "Take Drake",
    when: "Your **bot lane has priority**, or the **enemy jungler is on the other side** of the map taking the crab.",
    art: [{ src: "/monsters/drake.webp", alt: "Infernal Drake", position: "42% 50%" }],
  },
  {
    title: "Steal a buff",
    when: "Most junglers **start topside**, especially when they're **red side**. If they're blue side, check first. Buffs come back **5:00 after they die**, so the buff they **started on is up first**.",
    art: [
      { src: "/monsters/red-buff.webp", alt: "Red Brambleback", position: "50% 50%" },
      { src: "/monsters/blue-buff.webp", alt: "Blue Sentinel", position: "50% 50%" },
    ],
  },
]

/** Publishing a draft means deleting its `draft: true` (see lib/drafts.ts). */
export { published, SHOW_DRAFTS } from "@/lib/drafts"

/**
 * How to read the game once the first clear is done. Each `kind` has its own layout on /fundamentals, so six rules in
 * a row don't all look alike, and its picture carries part of the rule instead of repeating the text beside it.
 */
export type MapRule = {
  id: "tracking" | "ganking" | "invading" | "recalling" | "trading" | "holding-smite" | "baron"
  title: string
  /** The rule in one line. */
  summary: string
  draft?: boolean
} & (
  /** The Rift with a ward on their raptors, beside the points. */
  | { kind: "ward"; points: string[] }
  /** Two lanes, the wave on your side (gank) and at their tower (skip), then the other things a gank needs. */
  | { kind: "waves"; gank: string; skip: string; tips: string[] }
  /** Conditions that all have to hold, and a timer worth knowing. */
  | { kind: "checks"; checks: { title: string; text: string }[]; timer: { time: string; text: string } }
  /** What to do, in order, and what to avoid. `timers` stand on its picture, each a name and a time. */
  | { kind: "plan"; timers?: [string, string][]; steps: string[]; avoid: string[] }
  /** What they take, what you take instead, and how. */
  | { kind: "trade"; theirs: string; yours: string; points: string[] }
  /** When to keep Smite ready, when to spend it, and when to press it. */
  | { kind: "smite"; hold: string; spend: string; last: string }
)

export const mapRules: MapRule[] = [
  {
    id: "tracking",
    title: "Track the enemy jungler",
    summary: "Know **where they started**, and you know **where they'll be** when their first clear ends.",
    kind: "ward",
    points: [
      "**Ward their raptors.** It happens almost every game now: you place it, or ask your **mid laner** to. It catches them mid-clear, and the way they walk tells you **where they started**.",
      "**A full clear ends on the other side**, around the first crabs. Expect them there, ready to **gank that side** or fight for crab.",
      "**Then they go back.** Around **4:00** they're usually on the side they started on, and around **5:00** away from it again.",
      "**Missing camps** show where they've been. Check their camps as you pass.",
      "**Ping your laners** before the gank lands, not after.",
    ],
  },
  {
    id: "ganking",
    title: "Gank where the wave helps you",
    summary: "A gank works when **the wave**, **your laner** and **their Flash** all line up.",
    kind: "waves",
    gank: "The wave is **on your side**. They have a long walk to safety.",
    skip: "The wave is **at their tower**. They're safe, and you risk a dive. Wait for it to **bounce back**.",
    tips: [
      "**Your laner has to follow up**, with health, mana and ideally some crowd control. Without them, you're fighting alone.",
      "**Count Flashes.** A laner without Flash is the easiest gank on the map.",
    ],
  },
  {
    id: "invading",
    title: "Invade with information",
    summary: "Take their camps when **all three** are true. Missing one? Stay on your side and farm.",
    kind: "checks",
    checks: [
      { title: "You know where their jungler is", text: "Invade the side they're **not on**. Their last sighting tells you which side that is." },
      { title: "Your lanes can move first", text: "Lanes with **priority** reach a fight before theirs. If yours are pushed in, stay home." },
      { title: "You win the fight", text: "At your levels and items, if they show up. If not, **take camps, not fights**." },
    ],
    timer: { time: "5:00", text: "Buffs come back **5:00 after they die**. Note when theirs went down, and be there when it's back." },
  },
  {
    id: "recalling",
    title: "Recall with a plan",
    summary: "Back when your **camps are down** and you have **gold to spend**, so the trip costs you nothing.",
    kind: "plan",
    steps: ["**Clear** your camps", "**Recall** and buy, with a Control Ward", "Walk back as your camps **respawn**"],
    avoid: [
      "Backing with **too little gold**: a long walk for nothing.",
      "Resetting **during** an objective. Reset before it, and arrive with full health and Smite ready.",
      "Walking around **low**. A jungler on half health can't contest a crab or save a lane.",
    ],
  },
  {
    id: "trading",
    title: "Trade across the map",
    summary: "When they take something you **can't contest**, take something **on the other side**.",
    kind: "trade",
    theirs: "Drake, with their bot lane",
    yours: "Their top side camps, and the crab",
    points: [
      "**Don't fight a lost objective.** Walking in alone hands them a kill too.",
      "**Start when they commit.** The trade works while they're busy, not once they're done.",
      "**Ping it.** Your team needs to know you're not coming.",
    ],
  },
  {
    id: "holding-smite",
    title: "Hold Smite for objectives",
    summary: "Smite decides objectives. **Keep it ready** for them, and **press it last**.",
    kind: "smite",
    hold: "An **objective spawns soon**, or their jungler is close.",
    spend: "**Nothing is up.** Use it on a camp: Smite you never use is clear speed thrown away.",
    last: "Wait until the monster's health drops **below your Smite damage**: 600, 1,000 or 1,400, depending on how far your pet has grown.",
  },
  {
    id: "baron",
    title: "Start Baron when they're down a player",
    summary: "With **someone on their team dead**, Baron is far easier to take. **Their jungler** matters most.",
    kind: "plan",
    // The same since patch 26.1.
    timers: [["First spawn", "20:00"], ["Respawn", "6:00"], ["Buff lasts", "3:00"]],
    steps: ["**Win a fight** or catch someone, their jungler if you can", "**Gather** three or more at the pit", "**Start** while they're still dead"],
    avoid: [
      "Starting while **all five of them** are alive.",
      "**Dying while Baron is up.** Losing the **jungler** hurts your team the most.",
    ],
  },
]

/** One way to start the game, for the comparison on /fundamentals. */
export interface Start {
  name: string
  camp: string
  art: Option["art"]
  /** The camps in order, where the last step is where it leads, and when to take that route if there's more than one. */
  routes: { when?: string; steps: string[] }[]
  good: string[]
  bad: string[]
  /** Downsides bad enough to flag in red. */
  danger?: string[]
  /** The usual start, framed in the theme color. */
  standard?: boolean
}

/** Champions, as Data Dragon ids, under a label. */
export interface ChampionGroup {
  label: string
  text: string
  ids: string[]
  /** An item each champion rushes, shown on their portrait: Data Dragon item id, its name, and who buys it. */
  buys?: { item: string; name: string; champions: string[] }[]
}

/** One moment on the game clock in the first-camp example. */
export interface ClockEvent {
  time: string
  title: string
  text: string
  /** The moment that forces the choice, marked in red. */
  alert?: boolean
}

/** Buff start against raptor start, in Caleb's words (2026-12-18). */
export const firstCamp: {
  id: "first-camp"
  title: string
  summary: string
  starts: Start[]
  who: ChampionGroup[]
  risk: { title: string; summary: string; groups: ChampionGroup[]; points: string[]; fix: string }
  scenario: {
    title: string
    setup: string
    /** Champions on the map: you, and their jungler. */
    you: string
    them: string
    clock: ClockEvent[]
    stay: string
    best: string
    worst: string
    lesson: string
  }
  draft?: boolean
} = {
  id: "first-camp",
  title: "Buff start or raptor start?",
  summary:
    "Both spawn at **0:55**, and either one gets you **level 2**. A buff start is **safe and simple**. A raptor start buys **tempo**, but ties you to your raptors.",
  starts: [
    {
      name: "Buff start",
      camp: "Red Brambleback or Blue Sentinel",
      art: [
        { src: "/monsters/red-buff.webp", alt: "Red Brambleback", position: "50% 50%" },
        { src: "/monsters/blue-buff.webp", alt: "Blue Sentinel", position: "50% 50%" },
      ],
      routes: [{ steps: ["Red", "Krugs", "Raptors", "Wolves", "Gromp", "Blue"] }],
      good: [
        "**Reliable and safe.** It gives the enemy nothing to punish.",
        "**Simple pathing**: one direction, no confusing route.",
        "**Free after your clear** to go wherever the game needs you.",
      ],
      bad: ["**Slower tempo.** Your camps come back later than after a raptor start."],
      standard: true,
    },
    {
      name: "Raptor start",
      camp: "Crimson Raptor and five Raptors",
      art: [{ src: "/monsters/raptors.webp", alt: "Crimson Raptor", position: "38% 40%" }],
      // Both routes are Caleb's own rule (2026-12-29).
      routes: [
        {
          when: "**Full clear**: krugs second, or the pathing gets bad.",
          steps: ["Raptors", "Krugs", "Red", "Wolves", "Gromp", "Blue"],
        },
        {
          when: "**Early play**: red second, only for a **level 3 gank** in the lane you head to after krugs, a **quick recall** at level 3, or a **quick kill**.",
          steps: ["Raptors", "Red", "Krugs", "Gank or recall"],
        },
      ],
      good: [
        "**Faster tempo.** By the time you finish your clear and scuttle, your raptors are **almost back**.",
        "**A level 3 gank**, top or bot. Laners expect a **level 4** full clear, so it catches them off guard.",
        "**An early recall** when there's no gank angle: a **Long Sword** or **Amplifying Tome**, and a **Control Ward**. You still make it to scuttle in time, an item ahead.",
      ],
      bad: [
        "**Tied to your raptors.** To use the faster respawn, you have to go **straight back** to them.",
        "**No room to help lanes**: a bot gank, a good recall timing, even a quick play mid. [See a real game](#raptor-example)",
      ],
      danger: [
        "**Your raptors get stolen.** They're warded almost every game, so the enemy knows where you started. [The biggest risk](#raptor-risk)",
      ],
    },
  ],
  who: [
    {
      label: "Tempo farmers",
      text: "Weak in early skirmishes and bad at ganking before 6, so they **only care about clearing**.",
      ids: ["Shyvana", "Lillia", "Gwen"],
    },
    {
      label: "Early recall",
      text: "Fast on raptors, then **recall for one item**. Back at scuttle with it, they win **1v1s, 2v2s and 3v3s** there.",
      ids: ["LeeSin", "Qiyana", "Ekko", "Sylas"],
      buys: [
        { item: "1036", name: "Long Sword", champions: ["LeeSin", "Qiyana"] },
        { item: "1052", name: "Amplifying Tome", champions: ["Ekko", "Sylas"] },
      ],
    },
    {
      label: "Raptors most games",
      text: "Quick on raptors at level 1, they **start there more often than not**.",
      ids: ["Talon", "Belveth", "Kayn"],
    },
  ],
  risk: {
    title: "The biggest risk: stolen raptors",
    summary: "Your raptors are warded, so they know you'll come back. **The higher the elo, the more often they're waiting.**",
    groups: [
      { label: "Their jungler is an early bully", text: "They'll invade, and win the fight.", ids: ["LeeSin", "Graves", "Elise", "Rengar"] },
      {
        label: "Your mid can't contest early",
        text: "Their mid pushes in and **joins the invade**.",
        ids: ["Viktor", "Veigar", "AurelionSol", "Kassadin"],
      },
    ],
    points: [
      "**Steal theirs back** if you can: it's the right play. But if their **support defends** or your mid has **no priority**, it's risky and can wreck your tempo.",
    ],
    fix: "**Start at a buff, and there's nothing to invade.** Your raptors won't be back in time for them.",
  },
  scenario: {
    title: "Bot lane needs you",
    setup:
      "You're **Shyvana** on **red side**, so your raptors are **top side**. Your clear ends at the **bot scuttle**, the other side of the map. Their **Lee Sin** took the top one.",
    you: "Shyvana",
    them: "LeeSin",
    clock: [
      { time: "0:55", title: "Raptors first", text: "You start at your raptors, **top side**, for **tempo**." },
      { time: "3:20", title: "Bot scuttle taken", text: "Your raptors are back at **3:30**. Next stop: **all the way back up** to them." },
      { time: "3:22", title: "Bot lane starts a fight", text: "Right next to you. Without you, **they lose it**.", alert: true },
    ],
    stay: "You keep your tempo, but **bot lane loses the fight** without you.",
    best: "**One or two kills.** But their jungler, already top side, walked into **your raptors**: a lasting **XP lead**, and they hit **level 6 first**.",
    worst: "**They Flash away.** No kill, nothing, and when you recall, your **raptors are gone** too.",
    lesson:
      "It's only one camp, **4 CS**. But it puts you behind on XP, and late to **level 6**, the moment that matters most. **Start at a buff**, and you're free to take that gank.",
  },
}

/** One numbered section of /fundamentals. */
export interface Entry {
  id: string
  title: string
  draft?: boolean
}

/** Both parts of /fundamentals and their sections, in the order and numbering the page uses (drafts only in previews). */
export function contents(): { id: string; title: string; entries: Entry[] }[] {
  const [start] = published([firstCamp])
  const map = published(mapRules)
  return [
    { id: "first-six-minutes", title: "The first six minutes", entries: [{ id: "pets", title: "Pick your pet" }, ...(start ? [start] : []), ...rules] },
    ...(map.length ? [{ id: "reading-the-map", title: "Reading the map", entries: map }] : []),
  ]
}
