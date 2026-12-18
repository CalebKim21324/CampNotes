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
    art: [{ src: "/monsters/scuttle.webp", alt: "Rift Scuttler", position: "50% 45%" }],
  },
  {
    title: "Take Drake",
    when: "Your **bot lane has priority**, or the **enemy jungler is on the other side** of the map taking the crab.",
    art: [{ src: "/monsters/dragon.webp", alt: "Dragon", position: "100% 45%" }],
  },
  {
    title: "Steal a buff",
    when: "Most junglers **start topside**. Buffs come back **5:00 after they die**, so their **topside buff is up first**.",
    art: [
      { src: "/monsters/red-buff.webp", alt: "Red Brambleback", position: "38% 40%" },
      { src: "/monsters/blue-buff.webp", alt: "Blue Sentinel", position: "72% 35%" },
    ],
  },
]

/**
 * Drafts show in `pnpm dev`, in Vercel preview builds and in local builds run with SHOW_DRAFTS=1, never on the live
 * site, so nothing goes out under Caleb's name before he has read it. Publishing one means deleting its `draft: true`.
 */
export const SHOW_DRAFTS =
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview" || process.env.SHOW_DRAFTS === "1"

export const published = <T extends { draft?: boolean }>(list: T[]) => list.filter((x) => SHOW_DRAFTS || !x.draft)

/** The picture beside each map rule. All its words live here too, so the copy is in one file. */
export type MapVisual =
  /** Numbered steps; the last one is where it leads. */
  | { kind: "route"; steps: string[] }
  /** Two lanes: the wave on your side (gank) and at their tower (skip). */
  | { kind: "waves"; gank: string; skip: string }
  /** Conditions that all have to hold, and what to do when one doesn't. */
  | { kind: "checklist"; items: string[]; otherwise: string }
  /** What they take, and what you take instead. */
  | { kind: "trade"; theirs: string; yours: string }
  /** When to keep Smite ready, and when to spend it. */
  | { kind: "smite"; hold: string; spend: string }

/** How to read the game once the first clear is done. */
export interface MapRule {
  id: "tracking" | "ganking" | "invading" | "recalling" | "trading" | "holding-smite"
  title: string
  /** The rule in one line. */
  summary: string
  points: string[]
  visual: MapVisual
  draft?: boolean
}

export const mapRules: MapRule[] = [
  {
    id: "tracking",
    title: "Track the enemy jungler",
    summary: "Know **where they started**, and you know **where they'll be** when their first clear ends.",
    points: [
      "**Watch level 1.** An enemy laner who reaches lane late was helping their jungler, so that's **the side they started on**.",
      "**A full clear ends on the other side**, around the first crabs. Expect them there, ready to **gank that side** or fight for crab.",
      "**Missing camps** show where they've been. Check their camps as you pass, and **ward the side they'll end on**.",
      "**Ping your laners** before the gank lands, not after.",
    ],
    visual: {
      kind: "route",
      steps: [
        "Their bot laner is **late to lane**",
        "Their jungler **started bot side** and full clears",
        "They end **top side**, at the first crabs",
      ],
    },
    draft: true,
  },
  {
    id: "ganking",
    title: "Gank where the wave helps you",
    summary: "Gank lanes where the wave sits **on your side**. The enemy laner has a long walk home.",
    points: [
      "**Wave on your side:** they're far from their tower, with nowhere to run.",
      "**Wave at their tower:** they're safe, and you risk a dive. Wait for it to **bounce back**, or go somewhere else.",
      "**Your laner has to follow up**, with health, mana and ideally some crowd control. Without them, you're fighting alone.",
      "**Count Flashes.** A laner without Flash is the easiest gank on the map.",
    ],
    visual: {
      kind: "waves",
      gank: "The wave is **on your side**. They have a long walk to safety.",
      skip: "The wave is **at their tower**. They're safe, and you risk a dive.",
    },
    draft: true,
  },
  {
    id: "invading",
    title: "Invade with information",
    summary: "Take their camps when you **know where they are**, and your lanes can **move first**.",
    points: [
      "**Invade the side they're not on.** Their last sighting tells you which side that is.",
      "**Lanes with priority** reach a fight before theirs. If your lanes nearby are pushed in, stay home.",
      "**Take camps, not fights,** unless you win the fight at your levels and items.",
      "**Buffs come back 5:00 after they die.** Note when theirs went down, and be there when it's back.",
    ],
    visual: {
      kind: "checklist",
      items: ["You know where **their jungler** is", "Your lanes nearby can **move first**", "You **win the fight** if they show up"],
      otherwise: "Missing one? Stay on your side and farm.",
    },
    draft: true,
  },
  {
    id: "recalling",
    title: "Recall with a plan",
    summary: "Back when your **camps are down** and you have **gold to spend**, so the trip costs you nothing.",
    points: [
      "**Clear, then back.** Your camps respawn while you shop, and they're up when you return.",
      "**Have something to buy.** A back with too little gold is a long walk for nothing.",
      "**Reset before an objective, not during it.** Arrive with full health, Smite ready and a **Control Ward**.",
      "**Don't walk around low.** A jungler on half health can't contest a crab or save a lane.",
    ],
    visual: {
      kind: "route",
      steps: ["**Clear** your camps", "**Recall** and buy, with a Control Ward", "Walk back as your camps **respawn**"],
    },
    draft: true,
  },
  {
    id: "trading",
    title: "Trade across the map",
    summary: "When they take something you **can't contest**, take something **on the other side**.",
    points: [
      "**Don't fight a lost objective.** If they're on Drake with their bot lane, walking in alone hands them a kill too.",
      "**Take the other side:** their camps, the crab, or a tower with your laner.",
      "**Start when they commit.** The trade works while they're busy, not once they're done.",
      "**Ping it.** Your team needs to know you're not coming.",
    ],
    visual: {
      kind: "trade",
      theirs: "**Drake**, with their bot lane there",
      yours: "**Their camps** on the top side, and the crab",
    },
    draft: true,
  },
  {
    id: "holding-smite",
    title: "Hold Smite for objectives",
    summary: "Spend Smite on camps while nothing is up. **Keep it ready** when an objective is near.",
    points: [
      "**Objective soon, or their jungler close?** Keep Smite ready. Losing Drake to a Smite you spent on wolves hurts.",
      "**Nothing up?** Use it on camps. Smite you never use is clear speed thrown away.",
      "**Smite last.** Wait until the monster's health is **below your Smite damage**, then press it.",
      "**Know your number:** **600, 1,000 or 1,400**, depending on how far your pet has grown.",
    ],
    visual: {
      kind: "smite",
      hold: "An **objective spawns soon**, or their jungler is close",
      spend: "**Nothing is up**: use it on a camp",
    },
    draft: true,
  },
]
