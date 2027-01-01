import type { Written } from "@/lib/guides"

/**
 * Naafiri, written from Caleb's interview answers (2026-12-17). He said her runes and skill order match Wukong's;
 * check both against his ranked games once the Riot key has room. Chapter ids match the outline in lib/guides.ts.
 */
export const naafiri: Written = {
  "win-condition": {
    summary: "An **assassin at heart**: farm to **level 6**, then use every **R** to gank lanes, get kills and get fed.",
    parts: [
      {
        kind: "points",
        items: [
          "**Getting fed is her win condition.** Unlike Wukong she has no CC and can't frontline: she only does damage.",
          "Her **point-and-click R** does a lot of damage, which makes her an excellent **lane ganker** and **kill sweeper**.",
          "After 6, use R to gank **whenever it's up**, in any lane.",
          "**No engage.** Let someone else start the fight.",
          "She keeps **scaling well** through the mid and late game.",
        ],
      },
    ],
  },
  "first-clear": {
    summary: "Same as Wukong: start at a **buff** and full clear, usually from **top side to bottom**.",
    parts: [
      {
        kind: "clear",
        start: "blue",
        caption: "Top side to bottom, shown on blue side: **Blue** first, **Krugs** last, then the bottom **scuttle**. On red side, start at **Red**: it's the top-side buff there.",
      },
    ],
  },
  "early-game": {
    summary: "**Farm comes first**, but she has a little more room to gank than Wukong: her ganks aren't bad.",
    parts: [
      {
        kind: "points",
        items: [
          "Finish your clear, then use the free time: gank, or help **mid push the wave** for a good recall timing.",
          "Once she hits **6**, every R is a gank.",
        ],
      },
    ],
  },
  builds: {
    summary: "Default build: **Voltaic Cyclosword**, then **Black Cleaver**, then **Death's Dance**.",
    parts: [
      { kind: "build", slots: [[{ id: "6699" }], [{ id: "3071" }], [{ id: "6333" }]] },
      { kind: "points", items: ["I've also been experimenting with **Hubris**."] },
      { kind: "runes", primary: [8010, 9111, 9104, 8014], secondary: [8143, 8135], shards: ["adaptiveForce", "adaptiveForce", "health"] },
      { kind: "skills", max: ["Q", "E", "W"], levels: "QEWQQRQEQEREEWWRWW" },
    ],
  },
  "go-or-ignore": {
    summary: "**Hitting 6 comes first**, whoever you're against. After that, every **R** is a gank.",
    parts: [
      {
        kind: "calls",
        go: "**R is up**, in any lane. Before 6, only when your clear is done and the kill is there.",
        ignore: "Nobody else can **engage**, or the gank costs you camps before 6.",
        careful: "Their jungler invades early, like **Shaco** or **Rengar**. **Ward your jungle** and keep **Smite** ready.",
      },
    ],
  },
  "mid-game": {
    summary: "Same as Wukong: in solo queue, **don't care too much about objectives**. Play the game in front of you.",
    parts: [
      {
        kind: "points",
        items: [
          "Whether to take a drake depends on **wave states**, like bot and mid priority.",
          "Major objectives usually **slow down your tempo**. Take them when it's the **only right play**, or when they're **free**.",
          "Her time is better spent **ganking with R** and getting fed.",
          "This is a **solo queue** take. Pro play is the very opposite.",
        ],
      },
    ],
  },
  teamfights: {
    summary: "Wait for your team to **engage**, then **R a squishy** around **60% HP**, finish them and get the **reset**.",
    parts: [
      { kind: "clip", name: "naafiri", caption: "**Two kills** in a row: jump in, finish one, then go straight to the next." },
      {
        kind: "points",
        items: [
          "After 6 her teamfighting gets **quite strong**.",
          "Poke with **Q**, and use **E** to space out and kite.",
        ],
      },
    ],
  },
  mistakes: {
    summary: "Using **W** before the teamfight starts, or to go in.",
    parts: [
      {
        kind: "points",
        items: ["In teamfights, use W **with caution**. It makes her untargetable, so save it to **neutralize enemy CC** and key abilities."],
      },
    ],
  },
}
