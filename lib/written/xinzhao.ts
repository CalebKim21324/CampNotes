import type { Written } from "@/lib/guides"

/**
 * Xin Zhao, researched on 2026-12-18 and approved by Caleb the same day. The "save E
 * for the chase" tech is Caleb's (he's a Xin Zhao expert). His kit is
 * from Riot's Data Dragon tooltips for 16.24.1. Runes, items and skill order are the most common picks in the site's
 * own NA Emerald+ solo queue data for patch 26.24 (66 games), and match the big build sites.
 */
export const xinzhao: Written = {
  "win-condition": {
    summary: "An **early skirmisher**: gank and fight early, and **snowball** before their carries scale.",
    parts: [
      {
        kind: "points",
        items: [
          "**Strongest early.** **Q's knock-up**, **W's slow** and **E's charge** make every early gank a threat.",
          "**Get ahead, then end it.** He falls off as the game goes long, so turn leads into objectives.",
          "**R isolates a carry**: everyone but your target is knocked back, and you ignore damage from outside the circle.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and full clear, then look for a **gank**. **W** does most of your camp damage.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      {
        kind: "points",
        items: [
          "**Max W first.** Its slash and thrust hit the whole camp.",
          "Every **Q** hit cuts your other cooldowns by **1 second**, so W and E come back faster.",
          "**E** onto the big monster for **attack speed**.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "Gank early and often: **walk up**, **W** and **Q** to knock them up, and **save E** for when they run.",
    parts: [
      { kind: "combo", keys: ["W", "Q", "Auto", "Auto", "Auto", "E"] },
      {
        kind: "points",
        items: [
          "**Walk up if you can.** Keep **E** for when they **Flash or dash** away: it's your gap closer.",
          "**W first** from range: its thrust marks them **Challenged**, which gives **E** extra range for the chase.",
          "Your **third Q hit knocks up**. Land it before they Flash.",
          "Lanes with **crowd control** turn his ganks into kills. Start there.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Titanic Hydra**, **Plated Steelcaps**, then **Black Cleaver**. **Death's Dance** next.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "3748" }],
          [
            { id: "3047", when: "Their damage is mostly **physical**." },
            { id: "3111", when: "They have **magic damage** or a lot of **crowd control**." },
          ],
          [{ id: "3071" }],
          [{ id: "6333" }],
        ],
        then: { label: "Later:", ids: ["3026", "3156"] },
      },
      { kind: "runes", primary: [8010, 9111, 9104, 8014], secondary: [8347, 8304], shards: ["attackSpeed", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["W", "E", "Q"], levels: "EWQWWRWEWEREEQQRQQ" },
      {
        kind: "points",
        items: [
          "**Titanic Hydra** resets your attack: **Auto, Q, Auto, Hydra, Auto** knocks them up in a blink.",
          "This is the **most common setup** in NA Emerald+ solo queue on patch 26.24, from the site's own data.",
        ],
      },
    ],
  },
  "go-or-ignore": {
    summary: "**Gank early and often**, whoever you're against. He wants a lead before their carries scale.",
    parts: [
      {
        kind: "calls",
        go: "Your clear is done and you can **walk up**. Lanes with **crowd control** first.",
        ignore: "You'd have to spend **E** just to get there. You need it for when they run.",
        careful: "Their jungler **duels as well as you do** early. Don't fight in their jungle alone: bring your lanes.",
      },
    ],
  },
  "mid-game": {
    summary: "Keep fighting: **picks**, skirmishes and **Drake**, before their carries reach their items.",
    parts: [
      {
        kind: "points",
        items: [
          "**Catch someone** in the jungle with W, E and Q, then take the objective it opens.",
          "Group with your team. He wants fights **early and often**.",
          "Behind, he can't carry from farm. Play for your **lanes** and **vision**.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "**E** to their carry, hit them, then **R**: the rest of their team is knocked away.",
    parts: [
      { kind: "combo", keys: ["E", "Auto", "Q", "R", "Auto", "Auto"] },
      {
        kind: "points",
        items: [
          "**Hit your target before R.** Only the **Challenged** champion stays in; everyone else is knocked back.",
          "After R you're **immune to damage from outside** the circle. Finish the carry inside it.",
          "**Tanky frontlines** keep you from the back line. Flank instead of walking through them.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "**Wasting E** instead of saving it for the chase, letting the game go long, and pressing **R** before hitting your target.",
    parts: [
      {
        kind: "points",
        items: [
          "**Wasting E.** Its cooldown is long early, even with Q cutting it. If you can **walk up**, walk up. Use E **in reaction** to their **Flash, dash or escape**: it's the most fundamental Xin Zhao habit.",
          "**R first** knocks your target away too: hit them first, so they're Challenged.",
          "**Farming while ahead.** His lead fades if you don't use it.",
          "**Wasting Q** on a target that can Flash away from the third hit.",
        ],
      },
    ],
  },
}
