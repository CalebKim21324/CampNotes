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
  "3047": { name: "Plated Steelcaps", gold: 1200 },
  "3111": { name: "Mercury's Treads", gold: 1250 },
  "3748": { name: "Titanic Hydra", gold: 3300 },
  "6610": { name: "Sundered Sky", gold: 3100 },
  "6698": { name: "Profane Hydra", gold: 2850 },
  "2517": { name: "Endless Hunger", gold: 3100 },
  "6672": { name: "Kraken Slayer", gold: 3000 },
  "6676": { name: "The Collector", gold: 3000 },
  "6673": { name: "Immortal Shieldbow", gold: 3000 },
  "3036": { name: "Lord Dominik's Regards", gold: 3300 },
  "3031": { name: "Infinity Edge", gold: 3500 },
  "3161": { name: "Spear of Shojin", gold: 3100 },
  "6665": { name: "Jak'Sho, The Protean", gold: 3200 },
}

/** Boots: guide cards leave them out and show only the core legendary items. */
export const BOOTS = new Set(["1001", "3006", "3009", "3020", "3047", "3111", "3117", "3158"])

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
  8005: { name: "Press the Attack", icon: "perk-images/Styles/Precision/PressTheAttack/PressTheAttack.png", tree: 8000 },
  9105: { name: "Legend: Haste", icon: "perk-images/Styles/Precision/LegendHaste/LegendHaste.png", tree: 8000 },
  9923: { name: "Hail of Blades", icon: "perk-images/Styles/Domination/HailOfBlades/HailOfBlades.png", tree: 8100 },
  8137: { name: "Sixth Sense", icon: "perk-images/Styles/Domination/SixthSense/SixthSense.png", tree: 8100 },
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
  XinZhao: {
    Q: { name: "Three Talon Strike", image: "XinZhaoQ.png" },
    W: { name: "Wind Becomes Lightning", image: "XinZhaoW.png" },
    E: { name: "Audacious Charge", image: "XinZhaoE.png" },
    R: { name: "Crescent Guard", image: "XinZhaoR.png" },
  },
  Aatrox: {
    Q: { name: "The Darkin Blade", image: "AatroxQ.png" },
    W: { name: "Infernal Chains", image: "AatroxW.png" },
    E: { name: "Umbral Dash", image: "AatroxE.png" },
    R: { name: "World Ender", image: "AatroxR.png" },
  },
  Ambessa: {
    Q: { name: "Cunning Sweep", image: "AmbessaQ.png" },
    W: { name: "Repudiation", image: "AmbessaW.png" },
    E: { name: "Lacerate", image: "AmbessaE.png" },
    R: { name: "Public Execution", image: "AmbessaR.png" },
  },
  Viego: {
    Q: { name: "Blade of the Ruined King", image: "ViegoQ.png" },
    W: { name: "Spectral Maw", image: "ViegoW.png" },
    E: { name: "Harrowed Path", image: "ViegoE.png" },
    R: { name: "Heartbreaker", image: "ViegoR.png" },
  },
  Pantheon: {
    Q: { name: "Comet Spear", image: "PantheonQ.png" },
    W: { name: "Shield Vault", image: "PantheonW.png" },
    E: { name: "Aegis Assault", image: "PantheonE.png" },
    R: { name: "Grand Starfall", image: "PantheonR.png" },
  },
  Shyvana: {
    Q: { name: "Emberstrike", image: "ShyvanaQ.png" },
    W: { name: "Inferno Aegis", image: "ShyvanaW.png" },
    E: { name: "Molten Burst", image: "ShyvanaE.png" },
    R: { name: "Dragon's Descent", image: "ShyvanaR.png" },
  },
}
