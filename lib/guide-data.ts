/**
 * Items, runes and abilities that guides show as icons. Names, prices and icon paths come from
 * Data Dragon 16.24.1 (patch 26.24); check them when a patch changes an item a guide uses.
 */
export const ITEMS: Record<string, { name: string; gold: number }> = {
  "3026": { name: "Guardian Angel", gold: 3200 },
  "3071": { name: "Black Cleaver", gold: 3000 },
  "3078": { name: "Trinity Force", gold: 3333 },
  "3156": { name: "Maw of Malmortius", gold: 3100 },
  "6333": { name: "Death's Dance", gold: 3300 },
  "6697": { name: "Hubris", gold: 2800 },
  "6692": { name: "Eclipse", gold: 2900 },
  "6699": { name: "Voltaic Cyclosword", gold: 3000 },
  "2510": { name: "Dusk and Dawn", gold: 3100 },
  "4645": { name: "Shadowflame", gold: 3200 },
  "3089": { name: "Rabadon's Deathcap", gold: 3500 },
  "3157": { name: "Zhonya's Hourglass", gold: 3250 },
  "3135": { name: "Void Staff", gold: 3000 },
  "3020": { name: "Sorcerer's Shoes", gold: 1100 },
}

export const RUNE_TREES: Record<number, { name: string; icon: string }> = {
  8000: { name: "Precision", icon: "perk-images/Styles/7201_Precision.png" },
  8100: { name: "Domination", icon: "perk-images/Styles/7200_Domination.png" },
  8300: { name: "Inspiration", icon: "perk-images/Styles/7203_Whimsy.png" },
}

/** Each rune with its tree (8000 is Precision, 8100 Domination, 8300 Inspiration). */
export const RUNES: Record<number, { name: string; icon: string; tree: number }> = {
  8010: { name: "Conqueror", icon: "perk-images/Styles/Precision/Conqueror/Conqueror.png", tree: 8000 },
  9111: { name: "Triumph", icon: "perk-images/Styles/Precision/Triumph.png", tree: 8000 },
  9104: { name: "Legend: Alacrity", icon: "perk-images/Styles/Precision/LegendAlacrity/LegendAlacrity.png", tree: 8000 },
  8014: { name: "Coup de Grace", icon: "perk-images/Styles/Precision/CoupDeGrace/CoupDeGrace.png", tree: 8000 },
  8143: { name: "Sudden Impact", icon: "perk-images/Styles/Domination/SuddenImpact/SuddenImpact.png", tree: 8100 },
  8135: { name: "Treasure Hunter", icon: "perk-images/Styles/Domination/TreasureHunter/TreasureHunter.png", tree: 8100 },
  8299: { name: "Last Stand", icon: "perk-images/Styles/Sorcery/LastStand/LastStand.png", tree: 8000 },
  8347: { name: "Cosmic Insight", icon: "perk-images/Styles/Inspiration/CosmicInsight/CosmicInsight.png", tree: 8300 },
  8304: { name: "Magical Footwear", icon: "perk-images/Styles/Inspiration/MagicalFootwear/MagicalFootwear.png", tree: 8300 },
}

export const SHARDS = {
  attackSpeed: { name: "Attack speed", icon: "perk-images/StatMods/StatModsAttackSpeedIcon.png" },
  adaptiveForce: { name: "Adaptive force", icon: "perk-images/StatMods/StatModsAdaptiveForceIcon.png" },
  health: { name: "Health", icon: "perk-images/StatMods/StatModsHealthPlusIcon.png" },
  healthScaling: { name: "Scaling health", icon: "perk-images/StatMods/StatModsHealthScalingIcon.png" },
} as const
export type Shard = keyof typeof SHARDS

export type Key = "Q" | "W" | "E" | "R"

export const SPELLS: Record<string, Record<Key, { name: string; image: string }>> = {
  MonkeyKing: {
    Q: { name: "Crushing Blow", image: "MonkeyKingDoubleAttack.png" },
    W: { name: "Warrior Trickster", image: "MonkeyKingDecoy.png" },
    E: { name: "Nimbus Strike", image: "MonkeyKingNimbus.png" },
    R: { name: "Cyclone", image: "MonkeyKingSpinToWin.png" },
  },
  // Data Dragon keeps her old file names: W shows NaafiriR.png and R shows NaafiriW.png.
  Naafiri: {
    Q: { name: "Darkin Daggers", image: "NaafiriQ.png" },
    W: { name: "The Call of the Pack", image: "NaafiriR.png" },
    E: { name: "Eviscerate", image: "NaafiriE.png" },
    R: { name: "Hounds' Pursuit", image: "NaafiriW.png" },
  },
  Gwen: {
    Q: { name: "Snip Snip!", image: "GwenQ.png" },
    W: { name: "Hallowed Mist", image: "GwenW.png" },
    E: { name: "Skip 'n Slash", image: "GwenE.png" },
    R: { name: "Needlework", image: "GwenR.png" },
  },
}
