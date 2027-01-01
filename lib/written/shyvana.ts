import type { Written } from "@/lib/guides"

/**
 * Shyvana, researched on 2026-12-18 and approved by Caleb the same day. She was reworked
 * in 2026, and her kit here is from Riot's Data Dragon tooltips for 16.24.1. Runes, items and skill order are the
 * most common picks in the site's own NA Emerald+ solo queue data for patch 26.24 (181 games). Caleb counts her among
 * the tempo farmers who start raptors (see firstCamp in lib/fundamentals.ts), so her first clear is a raptor start.
 */
export const shyvana: Written = {
  "win-condition": {
    summary: "**Farm, build Fury, transform, then fight.** She wins games in **Dragon Form**.",
    parts: [
      { kind: "steps", steps: ["Farm", "Fury", "Dragon Form", "Objective"] },
      {
        kind: "points",
        items: [
          "**Fury** fills as you hit enemies. **R** turns you into a dragon: bigger, **Unstoppable** on the flight in, with empowered abilities.",
          "**Scalemail**: takedowns on champions and **large monsters** stack up, making her tankier all game.",
          "**Weak in early skirmishes.** She's a tempo farmer: clearing comes first.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "**Start at raptors** for tempo, full clear, take scuttle, then go **straight back** to your raptors.",
    parts: [
      {
        kind: "clear",
        start: "raptors",
        caption: "Raptor start, shown on red side, where raptors are **top side**: **Raptors** first, **Blue** last, then the bottom **scuttle**. On blue side your raptors are bottom side, so it ends at the top scuttle.",
      },
      {
        kind: "points",
        items: [
          "**Why raptors:** they respawn sooner. By the time you finish your clear and scuttle, they're **almost back**.",
          "**Q's passive**: your attacks deal bonus damage based on **max health** and lower Q's cooldown.",
          "**E** explodes on the big monster and **slows** it.",
          "Their jungler may **ward your raptors** and come to steal them. Know [the risks](/fundamentals#first-camp) first.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Don't force ganks before **Dragon Form**. Clear, take scuttle, and get back to your **raptors** as they respawn.",
    parts: [
      { kind: "combo", keys: ["E", "W", "Auto", "Q", "Auto"] },
      {
        kind: "points",
        items: [
          "**E first.** The slow makes the fight. If it misses, walk away.",
          "**W** gives a **shield** and speed toward champions, then explodes around you.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Trinity Force**, **Plated Steelcaps**, then **Spear of Shojin**. **Death's Dance** next.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "3078" }],
          [
            { id: "3047", when: "Their damage is mostly **physical**." },
            { id: "3111", when: "They have **magic damage** or a lot of **crowd control**." },
          ],
          [{ id: "3161" }],
          [{ id: "6333" }],
        ],
        then: { label: "Later:", ids: ["6665"] },
      },
      { kind: "runes", primary: [8005, 9111, 9105, 8299], secondary: [8347, 8304], shards: ["attackSpeed", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["Q", "W", "E"], levels: "QEWQQRQWQWRWWEEREE" },
      { kind: "points", items: ["This is the **most common setup** in NA Emerald+ solo queue on patch 26.24, from the site's own data."] },
    ],
  },
  "go-or-ignore": {
    summary: "**Power farm**, whoever you're against. She fights in **Dragon Form**, not before it.",
    parts: [
      {
        kind: "calls",
        go: "You have the **Fury** to transform, or a lane is overextended and **E** will land.",
        ignore: "Your team pings before **Dragon Form** and the angle is shady. Keep clearing.",
        careful: "Their jungler invades early, like **Shaco** or **Rengar**. **Ward your camps**, keep **Smite** ready and don't fight them alone.",
      },
    ],
  },
  "mid-game": {
    summary: "**Have Fury before every objective.** Arrive ready to transform.",
    parts: [
      {
        kind: "points",
        items: [
          "Plan your **Fury** around Drake and Baron timers, so Dragon Form is ready when the fight starts.",
          "**Drakes** and other large monsters stack **Scalemail**. Take them.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "**R in**: you're **Unstoppable** on the way, and enemies below you **flee**.",
    parts: [
      { kind: "combo", keys: ["R", "E", "W", "Q", "Auto"] },
      {
        kind: "points",
        items: [
          "In Dragon Form, **W heals** you if its explosion hits a champion.",
          "Dragon Form **Q** gains a **bite** that deals **true damage**.",
          "Dragon Form **E** pierces and leaves **fire** behind: aim through their team.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Fighting **without Fury**, and chasing after a missed **E**.",
    parts: [
      {
        kind: "points",
        items: [
          "**No Fury, no Dragon Form.** Don't start fights you can't transform for.",
          "**Missed E**: no slow, no fight. Back off.",
          "**Ganking early** instead of farming. Her early fights are weak.",
        ],
      },
    ],
  },
}
