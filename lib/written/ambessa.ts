import type { Written } from "@/lib/guides"

/**
 * Ambessa, researched on 2026-12-18 and approved by Caleb the same day. Her kit is from
 * Riot's Data Dragon tooltips for 16.24.1. Runes, items and skill order are the most common picks in the site's own
 * NA Emerald+ solo queue data for patch 26.24 (51 games; her full builds are a smaller sample).
 */
export const ambessa: Written = {
  "win-condition": {
    summary: "An **energy bruiser** who dashes with every ability. Build up, then **R** onto their carry.",
    parts: [
      {
        kind: "points",
        items: [
          "**Drakehound's Step**: press move or attack while casting, and she **dashes**. Her next auto hits harder and **refunds energy**.",
          "**R** makes her **Unstoppable** and blinks her to the **farthest enemy champion** in a line, then suppresses and stuns them.",
          "Her abilities **heal** her, so she wins **extended fights** once she has items.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and full clear. **Auto after every ability** to keep your energy up.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      {
        kind: "points",
        items: [
          "**Every cast, then a dash, then an auto.** The empowered auto refunds energy, so you never run dry.",
          "**Q's edge** hits hardest. A hit readies **Sundering Slam**, her second Q.",
          "Dash out of **E** for a **second strike** at the end of it.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Gank with **E's slow** and **Q**. She has no hard crowd control until **R**, so pick lanes that set it up.",
    parts: [
      { kind: "combo", keys: ["Q", "Auto", "E", "Auto", "W", "Q"] },
      {
        kind: "points",
        items: [
          "**W** shields you while she braces. Take a hit during it, and the slam deals **more damage**.",
          "Gank lanes with **crowd control** of their own.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Profane Hydra**, **Plated Steelcaps**, then **Death's Dance**. **Endless Hunger** next.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "6698" }],
          [
            { id: "3047", when: "Their damage is mostly **physical**." },
            { id: "3111", when: "They have **magic damage** or a lot of **crowd control**." },
          ],
          [{ id: "6333" }],
          [{ id: "2517" }],
        ],
        then: { label: "Later:", ids: ["3156", "6699"] },
      },
      { kind: "runes", primary: [8010, 9111, 9105, 8299], secondary: [8347, 8304], shards: ["adaptiveForce", "adaptiveForce", "health"] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "QEWQQRQEQEREEWWRWW" },
      { kind: "points", items: ["This is the **most common setup** in NA Emerald+ solo queue on patch 26.24, from the site's own data."] },
    ],
  },
  "go-or-ignore": {
    summary: "**R decides it.** Farm until she can reach someone who matters, whoever you're against.",
    parts: [
      {
        kind: "calls",
        go: "The lane has **crowd control** of its own, or **R** is up and their carry is walking alone.",
        ignore: "Before R, any lane that can't hold them for you. She has **no hard crowd control** yet.",
        careful: "Their jungler invades early, like **Shaco** or **Rengar**. **Ward your jungle** and keep **Smite** ready.",
      },
    ],
  },
  "mid-game": {
    summary: "Fight with **R** up: it's how she reaches the champion who matters.",
    parts: [
      {
        kind: "points",
        items: [
          "Look for **picks** on carries walking alone. R wins those fights outright.",
          "Group for **Drake** and **Baron** once **Death's Dance** is done.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "Let their frontline commit, then **R the carry** and keep dashing to stay on them.",
    parts: [
      { kind: "combo", keys: ["R", "Q", "Auto", "E", "Auto", "W", "Q"] },
      {
        kind: "points",
        items: [
          "**R hits the farthest champion in the line.** Aim past the frontline, at the carry behind it.",
          "**Auto between abilities**, or your energy runs out mid-fight.",
          "**Slows and kiting** keep her out of auto range. Wait for R before you go in.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Forgetting the **auto after each dash**, and aiming **R** at the wrong champion.",
    parts: [
      {
        kind: "points",
        items: [
          "**No auto, no energy.** Skipping it leaves her empty in the middle of a fight.",
          "**R goes to the farthest enemy** in the line, not the closest. Check the line first.",
          "**W too early**: brace when their damage is coming, not before.",
        ],
      },
    ],
  },
}
