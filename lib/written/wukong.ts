import type { Written } from "@/lib/guides"

/** Wukong, written from Caleb's interview answers (2026-12-17). Chapter ids match the outline in lib/guides.ts. */
export const wukong: Written = {
  "win-condition": {
    summary: "A **level 6** champion: farm to your ultimate, then win the fights. Consistent, and easy to play.",
    parts: [
      { kind: "steps", steps: ["Full clear", "Scuttle", "Full clear", "Next scuttle", "Level 6"] },
      {
        kind: "points",
        items: [
          "**Camps come first.** Gank or invade only when every camp is cleared and the angle actually looks good.",
          "**Weak before 6.** With R up he matches almost any jungler 1v1 and skirmishes hard.",
          "**First item is the real spike.** From there he deals damage, frontlines, and uses **W** to dodge abilities and CC.",
          "**Late game** he holds up, but ADCs and mages on 5 or 6 items still outscale him: they fight from range, he's melee.",
          "**Ahead,** he's one of the most reliable scaling bruisers there is. Win the fights, take objectives, snowball.",
          "**Behind** from early deaths, failed ganks, lost tempo or stolen camps, his scaling stalls. Don't count on your team to carry.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Start at a **buff** and full clear, usually from **top side to bottom**. Nothing fancy.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
      { kind: "points", items: ["**Don't start raptors.** He isn't fast on them, and raptor starts come with [a lot of downsides](/fundamentals#first-camp)."] },
    ],
  },
  builds: {
    summary: "Rush **Eclipse** instead of Trinity Force: cheaper, more burst, and an earlier spike. It's very underrated.",
    parts: [
      { kind: "swap", from: "3078", to: "6692" },
      {
        kind: "build",
        slots: [
          [{ id: "6692" }],
          [{ id: "3071" }],
          [
            { id: "6333", when: "Their **physical damage** is the threat, usually a fed ADC." },
            { id: "3156", when: "Lots of **magic damage**, especially an AP jungler and AP mid, or AP assassins." },
          ],
        ],
        then: { label: "Then it depends on the game, often", ids: ["3026"] },
      },
      { kind: "runes", primary: [8010, 9111, 9104, 8014], secondary: [8143, 8135], shards: ["attackSpeed", "adaptiveForce", "health"] },
      { kind: "points", items: ["Take **flat health**, not scaling health: it makes the first clear at least **2 to 4 seconds faster**."] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "EQWQQRQEQEREEWWRWW" },
    ],
  },
  "early-game": {
    summary: "No set plan: it depends on the game and where you're pathing. **Finish your clear first**, then use the free time.",
    parts: [
      {
        kind: "points",
        items: [
          "Visit **mid** to gank, or to help your mid laner **push the wave** for a good recall timing. That works before 6 and all game long.",
          "Stay **flexible**. Read the game instead of following a script.",
        ],
      },
    ],
  },
  "mid-game": {
    summary: "In solo queue, **don't care too much about objectives**. Play the game in front of you.",
    parts: [
      {
        kind: "points",
        items: [
          "A drake won't win the game by itself. Whether to take it depends on **wave states**, like bot and mid priority.",
          "Major objectives are **low priority** for me: they usually slow down your tempo. Take them when it's the **only right play**, or when they're **free**.",
          "There's no rule that you have to take **grubs** or **Herald**. Different games call for different plays.",
          "When a fight does break out at an objective, good: Wukong is **strong in objective fights**.",
          "This is a **solo queue** take. Pro play is the very opposite.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Never **W to engage**. W is a **disengage**, or a dash further in when the kill is **guaranteed**.",
    parts: [
      {
        kind: "points",
        items: [
          "**W before E in a teamfight** is one of the worst things you can do. Never do it.",
          "**W into E** is only fine for a quick, free gank angle: a **free kill**, and that's it.",
        ],
      },
    ],
  },
  "go-or-ignore": {
    summary: "**Hitting 6 comes first**, whoever you're against. After that, go where the fight is.",
    parts: [
      {
        kind: "calls",
        go: "Every camp is cleared and the angle looks good. With **R** up, look for the fight.",
        ignore: "Your team pings, but the angle is shady. He's **weak before 6**: finish the clear.",
        careful: "Their jungler invades early, like **Shaco** or **Rengar**. **Ward your jungle** and keep **Smite** ready.",
      },
    ],
  },
  teamfights: {
    summary: "Go in **second**: chip the frontline with short cooldowns, then jump the **backline**.",
    parts: [
      { kind: "clip", name: "wukong", caption: "**Four kills** in one fight at Baron, with **R** right in the middle of them." },
      { kind: "combo", keys: ["E", "Auto", "Q", "R", "W", "Auto", "Q", "R"] },
      {
        kind: "points",
        items: [
          "Hit the frontline with **auto, Q and E** to stack Conqueror. **Save W and R.**",
          "Jump the **ADC or mage** as soon as you get the chance.",
          "Be the **second line of engage.** Go first only when nobody else can.",
          "Into **AD comps without much range**, Wukong can be a free win.",
        ],
      },
      { kind: "champions", label: "Comps he struggles into: magic damage, CC and long range", ids: ["Orianna", "Anivia", "Cassiopeia", "Taliyah", "Hwei"] },
    ],
  },
}
