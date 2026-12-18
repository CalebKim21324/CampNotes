import type { Written } from "@/lib/guides"

/**
 * Aatrox, a DRAFT (2026-12-18) researched for Caleb to review: listed in `drafts` in lib/guides.ts. His kit is from
 * Riot's Data Dragon tooltips for 16.24.1. Runes, items and skill order are the most common picks in the site's own
 * NA Emerald+ solo queue data for patch 26.24 (45 games). He's a rare jungler, so the sample is small.
 */
export const aatrox: Written = {
  "win-condition": {
    summary: "A **drain bruiser**: build up, then win **long fights** on the healing from his **passive**, **E** and **R**.",
    parts: [
      {
        kind: "points",
        items: [
          "**Q's sweet spots** decide everything. Hit enemies with the **edge** of each swing for more damage and a **knock-up**.",
          "**Healing carries him**: E heals him for part of the damage he deals to champions, more with **R**.",
          "**Slow early.** He comes online with his **first item**, and peaks in mid-game teamfights.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and full clear. Land **Q's edges** on the big monster, and let your **passive** heal you.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      {
        kind: "points",
        items: [
          "Your **passive** heals off the monster's **max health**, so big camps keep you healthy.",
          "**W** the big monster: if it stays in the area, it's **pulled back** and hit again.",
          "**E during a Q wind-up** to line up the sweet spot.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Gank when **W** can land: its pull sets up your **Q** sweet spots. Before first item, **countergank** more than you force.",
    parts: [
      { kind: "combo", keys: ["W", "Q", "E", "Q", "Q"] },
      {
        kind: "points",
        items: [
          "**W first.** If they don't leave the area, they're pulled into your next Q.",
          "**E between swings** to keep each Q on its edge.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Hubris**, **Plated Steelcaps**, then **Sundered Sky**. **Death's Dance** next.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "6697" }],
          [
            { id: "3047", when: "Their damage is mostly **physical**." },
            { id: "3111", when: "They have **magic damage** or a lot of **crowd control**." },
          ],
          [{ id: "6610" }],
          [{ id: "6333" }],
        ],
        then: { label: "Later:", ids: ["3156", "3071"] },
      },
      { kind: "runes", primary: [8010, 9111, 9105, 8299], secondary: [8347, 8304], shards: ["adaptiveForce", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "QEQWQRQEQEREEWWRWW" },
      {
        kind: "points",
        items: [
          "Some players rush **Sundered Sky** instead, so camps stop costing them health.",
          "This is the **most common setup** in NA Emerald+ solo queue this patch, from the site's own data.",
        ],
      },
    ],
  },
  matchups: {
    summary: "Good in **long melee fights**. Struggles against **kiting** and **anti-heal**.",
    parts: [
      {
        kind: "points",
        items: [
          "**Grievous Wounds** cuts your healing. Fight short, and pick your moment.",
          "**Ranged, mobile** teams kite your Q. Flank, and wait for their dashes.",
          "Against **melee divers**, stand your ground: your healing wins drawn-out trades.",
        ],
      },
    ],
  },
  "mid-game": {
    summary: "Play around **R**: with it up, take fights and objectives. Without it, farm and wait.",
    parts: [
      {
        kind: "points",
        items: [
          "**R** gives attack damage, healing and speed, and **takedowns extend it**. Start fights with it ready.",
          "Group for **Drake** and **Baron**: his teamfights are his strength.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "**Flank**, hit **several enemies** with Q's edges, and **R** to out-heal their damage.",
    parts: [
      { kind: "combo", keys: ["R", "W", "Q", "E", "Q", "Q"] },
      {
        kind: "points",
        items: [
          "**R before you go in**, so the healing and speed are there when you need them.",
          "Look for **Q edges on two or three** enemies at once.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Hitting with the **center of Q**, and using **E** to go in instead of to aim.",
    parts: [
      {
        kind: "points",
        items: [
          "**Q's center** deals less damage and **doesn't knock up**.",
          "**E** is your aim, not your engage. Save it for the sweet spots.",
          "**Fighting into anti-heal** as if it weren't there.",
        ],
      },
    ],
  },
}
