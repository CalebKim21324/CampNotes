import type { Written } from "@/lib/guides"

/**
 * Gwen, researched for Caleb and approved by him on 2026-12-18, with his note that she's weak until her first or
 * second item. Her kit is from Riot's Data Dragon tooltips for 16.24.1. Runes, items, spells and skill order are the most common picks in the site's own NA
 * Emerald+ solo queue data for patch 26.24 (42 games), so check them again as more games come in.
 */
export const gwen: Written = {
  "win-condition": {
    summary: "A **scaling skirmisher**: farm safely until your **first or second item**, then win fights inside your **Hallowed Mist**.",
    parts: [
      {
        kind: "points",
        items: [
          "**Weak until her first or second item.** Before that she's **extremely underwhelming**: farm safely and don't force fights.",
          "**No crowd control until R.** Don't count on early ganks.",
          "**Hallowed Mist (W)** makes you untargetable to anyone **outside it**. Ranged champions have to walk in to hit you.",
          "She **scales hard**: every item makes **Q** and **R** hit harder.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and **full clear**. Build **4 stacks** with autos, then finish each camp with a full **Q**.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      { kind: "combo", keys: ["E", "Auto", "Auto", "Auto", "Auto", "Q"] },
      {
        kind: "points",
        items: [
          "**Every auto adds a stack**, up to 4. Q then snips **six times** instead of two.",
          "Keep the big monster in the **center** of Q: the center deals **true damage**.",
          "**E** gives attack speed and range, and its **first hit refunds** part of the cooldown, so it's up for every camp.",
          "Some Gwen players **start raptors** for tempo, since she can't gank before 6 anyway. Know [the risks](/fundamentals#first-camp) first.",
        ],
      },
    ],
  },
  "early-game": {
    summary: "**Farm first.** Before 6 she has no crowd control, so gank only lanes that **set it up for you**.",
    parts: [
      {
        kind: "points",
        items: [
          "Gank lanes where your laner has **crowd control** and the wave is **on your side**.",
          "**Countergank** rather than force a gank: show up where their jungler is already committed.",
          "At **6**, R's **slow** and three casts turn your ganks on.",
          "Avoid early **1v1s with strong early junglers**. They want the fight before your items.",
        ],
      },
    ],
  },
  builds: {
    summary: "**Dusk and Dawn**, **Sorcerer's Shoes**, then **Shadowflame**. Finish with **Rabadon's**, **Zhonya's** or **Void Staff**.",
    parts: [
      {
        kind: "build",
        slots: [
          [{ id: "2510" }],
          [{ id: "3020" }],
          [{ id: "4645" }],
          [
            { id: "3089", when: "You're **ahead** and want more damage." },
            { id: "3157", when: "Their **AD assassins** or divers focus you." },
            { id: "3135", when: "They build **magic resist**." },
          ],
        ],
      },
      { kind: "runes", primary: [8010, 9111, 9104, 8299], secondary: [8347, 8304], shards: ["attackSpeed", "adaptiveForce", "healthScaling"] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "QEQWQRQEQEREEWWRWW" },
      {
        kind: "points",
        items: [
          "Take **Ghost** with Smite, not Flash: most Gwen junglers do. It keeps you on your target once you're in.",
          "This is the **most common setup** in NA Emerald+ solo queue on patch 26.24, from the site's own data.",
        ],
      },
    ],
  },
  "go-or-ignore": {
    summary: "**Power farm**, whoever you're against. A ping doesn't change that before your items.",
    parts: [
      {
        kind: "calls",
        go: "Your laner has **crowd control** and the wave is on your side, or their jungler is already committed and you can **countergank**.",
        ignore: "Any other ping before your **first or second item**. She's a weak ganker until then.",
        careful: "Their jungler is strong early or invades, like **Shaco** or **Rengar**. **Ward your entrances**, keep **Smite** ready and don't contest.",
      },
    ],
  },
  "mid-game": {
    summary: "Play around **R**: take fights and objectives when it's up, and **farm** when it's down.",
    parts: [
      {
        kind: "points",
        items: [
          "**Shadowflame** and your next item are big spikes. Group for **Drake** and **Baron** once they're done.",
          "When nothing is up, **farm** your camps and side waves: her power comes from items.",
          "Walk in with **Smite** and **R** ready. Without R, she has no way to stop them leaving.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "Wait for their **key abilities**, then **E in**, drop **W**, and land all **three R casts**.",
    parts: [
      { kind: "combo", keys: ["R", "E", "W", "Auto", "Q", "R", "R"] },
      {
        kind: "points",
        items: [
          "**R** recasts twice within **6 seconds**, with more needles each time. Use all three.",
          "Drop **W** when their **ranged damage** starts firing. Everyone outside it loses you.",
          "**Recast W** to call the Mist to you as the fight moves.",
          "Keep their carries in the **center of Q** for **true damage**.",
          "**Melee divers** can fight inside the Mist, and **towers ignore it**. It won't save you in a dive.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Pressing **Q** without stacks, and using **W** before the fight starts.",
    parts: [
      {
        kind: "points",
        items: [
          "**Q at zero stacks** snips only twice. Auto **four times** first.",
          "**W too early** wastes it. Wait until their damage is coming.",
          "**Fighting before 6** or before **Dusk and Dawn**: she's weak until then.",
          "**Hitting with the edge of Q**: only the center deals true damage.",
        ],
      },
    ],
  },
}
