import type { Written } from "@/lib/guides"

/**
 * Viego, a DRAFT (2026-12-18) researched for Caleb to review: listed in `drafts` in lib/guides.ts. His kit is from
 * Riot's Data Dragon tooltips for 16.24.1. Runes, items and skill order are the most common picks in the site's own
 * NA Emerald+ solo queue data for patch 26.24 (276 games), and match the big build sites.
 */
export const viego: Written = {
  "win-condition": {
    summary: "A **reset assassin**: get one kill, **possess** them, and chain the fight from there.",
    parts: [
      {
        kind: "points",
        items: [
          "**Possession**: attack a fallen enemy's wraith to **become them**, with their abilities and items. You heal as you take over.",
          "**R** executes the **lowest-health** champion nearby, with damage based on their **missing health**.",
          "He **scales with crit items**, and gets more dangerous as the game goes on.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and full clear. Weave **Q** and autos: the first auto after an ability **hits twice**.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      { kind: "combo", keys: ["Q", "Auto", "W", "Auto", "Q", "Auto"] },
      {
        kind: "points",
        items: [
          "**Q's passive** adds damage based on **current health**, so it shreds big monsters early.",
          "**E** on a wall next to the camp: inside the Mist you get **attack speed**.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Gank from **E's Mist**, camouflaged, and land the **W stun**.",
    parts: [
      { kind: "combo", keys: ["E", "W", "Auto", "Q", "Auto"] },
      {
        kind: "points",
        items: [
          "**Charge W** for a longer stun, but they see you slow down. A short charge from close range is often enough.",
          "**Hail of Blades** makes your first three autos fast: gank lanes where you can reach them.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Kraken Slayer**, then **The Collector**, then **Immortal Shieldbow**. Crit all the way.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "6672" }],
          [{ id: "3047" }],
          [{ id: "6676" }],
          [
            { id: "6673", when: "You need to survive their **burst**." },
            { id: "3036", when: "They stack **armor**." },
            { id: "3031", when: "You're **ahead** and want more damage." },
          ],
        ],
      },
      { kind: "runes", primary: [9923, 8143, 8137, 8135], secondary: [9111, 9104], shards: ["attackSpeed", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "QWQEQRQEQEREEWWRWW" },
      {
        kind: "points",
        items: [
          "**Conqueror** is the other common page, for longer fights.",
          "This is the **most common setup** in NA Emerald+ solo queue this patch, from the site's own data.",
        ],
      },
    ],
  },
  matchups: {
    summary: "Strong into **squishy** teams, where resets chain. Harder into **tanks** and junglers who beat him **1v1** early.",
    parts: [
      {
        kind: "points",
        items: [
          "**Squishy teams** give him kills to possess. Every reset makes the next one easier.",
          "**Tanky teams** don't die fast enough to reset off. Look for picks on their carries instead.",
          "Against **early duelists**, farm and wait for your items.",
        ],
      },
    ],
  },
  "mid-game": {
    summary: "Play for **picks and skirmishes**: every fight is a chance to reset.",
    parts: [
      {
        kind: "points",
        items: [
          "**E** through the jungle for camouflage and speed, and catch people walking alone.",
          "Take **Drake** and **Baron** after a won fight, while their team is down.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "**Don't go first.** Wait for the first kill, then possess and chain resets with **R**.",
    parts: [
      {
        kind: "points",
        items: [
          "While possessing, your **R slot is a free Heartbreaker**. Use it to jump to the next low target.",
          "Possess the champion whose **kit helps most** right now: a tank to survive, a carry to deal damage.",
          "**R** knocks back everyone around your target. Use it to break up their peel.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Diving first with **no reset** in sight, and possessing the wrong champion.",
    parts: [
      {
        kind: "points",
        items: [
          "**Going in first** with nobody low enough to reset off.",
          "**Possessing by reflex.** Pick the body that wins the rest of the fight.",
          "**Holding W too long**, so they see you coming and walk away.",
        ],
      },
    ],
  },
}
