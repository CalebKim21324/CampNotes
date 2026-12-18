/**
 * The jungle fundamentals, shared by the homepage and /fundamentals. The advice is Caleb's.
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
