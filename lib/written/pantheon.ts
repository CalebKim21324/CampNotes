import type { Written } from "@/lib/guides"

/**
 * Pantheon, a DRAFT (2026-12-18) researched for Caleb to review: listed in `drafts` in lib/guides.ts. His kit is
 * from Riot's Data Dragon tooltips for 16.24.1. He's rare in the jungle: only 28 NA Emerald+ games this patch in the
 * site's own data, so the build is the most common one there, cross-checked against the big build sites.
 */
export const pantheon: Written = {
  "win-condition": {
    summary: "An **early snowball** jungler: strong **level 3 ganks** with a point-and-click stun. He falls off if he doesn't get ahead.",
    parts: [
      {
        kind: "points",
        items: [
          "**W** leaps onto a target and **stuns** them. No skillshot to miss.",
          "**Mortal Will**: every few spells or attacks, your **next spell is empowered**.",
          "**Use the early game.** Later, carries outscale him and his lead fades.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and clear toward a **gank**. Tap **Q** on camps: it refunds part of its cooldown.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      {
        kind: "points",
        items: [
          "**Tap Q** to thrust instead of throwing. It's quicker, and part of the cooldown comes back.",
          "Save an **empowered spell** for the big monster.",
          "**Skipping a camp** for an early gank is fine on him: his level 3 is his best window.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Gank at **level 3**: **W** stuns on arrival, then **E** and **Q**.",
    parts: [
      { kind: "combo", keys: ["W", "Auto", "E", "Q"] },
      {
        kind: "points",
        items: [
          "Empowered **W** makes your next auto **strike several times**.",
          "**Hold Q** to throw it: it deals more to targets **low on health**, so save it to finish them.",
          "**R** drops you in from far away: join a fight or gank across the map.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Black Cleaver** first, then **Plated Steelcaps** and **Death's Dance**.",
    parts: [
      {
        kind: "build",
        slots: [
          [
            { id: "3071", when: "The default: tankier, for longer fights." },
            { id: "6692", when: "You're **ahead** and want burst." },
          ],
          [
            { id: "3047", when: "Their damage is mostly **physical**." },
            { id: "3111", when: "They have **magic damage** or a lot of **crowd control**." },
          ],
          [{ id: "6333" }],
          [{ id: "3026" }],
        ],
      },
      { kind: "runes", primary: [8010, 9111, 9104, 8014], secondary: [8347, 8304], shards: ["attackSpeed", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["Q", "W", "E"], levels: "QWEQQRQWQWRWWEEREE" },
      { kind: "points", items: ["Few Pantheons jungle, so this build rests on **few games**. Check it as more come in."] },
    ],
  },
  matchups: {
    summary: "Strong into **squishy, immobile** lanes he can stun and kill early. Weak into **scaling** teams.",
    parts: [
      {
        kind: "points",
        items: [
          "**Immobile laners** can't escape a point-and-click stun. Gank them first.",
          "Against **late-game** teams, end early: every minute favors them.",
          "**E** blocks damage from **one direction**, except towers. Turn it toward their damage.",
        ],
      },
    ],
  },
  "mid-game": {
    summary: "Turn early leads into **objectives**, and use **R** to join fights anywhere.",
    parts: [
      {
        kind: "points",
        items: [
          "**R** lets you show up across the map: punish fights your team is already in.",
          "Behind, play for **picks**, not front-to-back fights.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "Look for a **pick**: **R** in, **W** the carry, and **E** to block their damage.",
    parts: [
      { kind: "combo", keys: ["R", "W", "Auto", "E", "Q"] },
      {
        kind: "points",
        items: [
          "**R** readies your **empowered spell**: follow it with an empowered W.",
          "**E** toward their damage, so your back isn't exposed.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "**Farming** when you should be ganking, and turning **E** the wrong way.",
    parts: [
      {
        kind: "points",
        items: [
          "**A slow early game** wastes his best window.",
          "**E** only blocks damage from the direction you face.",
          "**Throwing Q** at full-health targets: it hits hardest on low ones.",
        ],
      },
    ],
  },
}
