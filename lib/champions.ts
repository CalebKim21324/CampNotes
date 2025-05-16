import type { ChampionData } from "./types"

// Mock data for champions
const championsData: ChampionData[] = [
  {
    id: "1",
    name: "Hecarim",
    slug: "hecarim",
    description:
      "The Shadow of War, a spectral fusion of man and beast, Hecarim excels at initiating fights and diving the backline.",
    tier: 1,
    winRate: 52.4,
    pickRate: 8.7,
    banRate: 4.2,
    rankChange: 2,
    patch: "15.10",
    counters: ["Warwick", "Trundle", "Olaf"],
    counteredBy: ["Rammus", "Amumu", "Udyr"],
    synergies: [
      { champion: "Orianna", role: "Mid" },
      { champion: "Yuumi", role: "Support" },
      { champion: "Malphite", role: "Top" },
    ],
    difficulty: 5,
    earlyGameRating: 7,
    midGameRating: 9,
    lateGameRating: 6,
    aiAdvice: {
      earlyGame:
        "Focus on full clearing your jungle and look for ganks after level 4. Your E (Devastating Charge) provides strong gank potential, especially in lanes with CC.",
      midGame:
        "Prioritize Herald and Dragon control. Use your ultimate to engage team fights or to counter-gank. Build towards Trinity Force for damage or Divine Sunderer against tankier teams.",
      lateGame:
        "Look for flanks with your ultimate to disrupt the enemy backline. Position yourself to knock priority targets towards your team.",
      proTips: [
        "Use your E + R combo to bypass wards and gank from unexpected angles",
        "Your Q stacks movement speed, use it before engaging for maximum damage",
        "Ghost is often better than Flash on Hecarim for extended chases",
        "Consider building Dead Man's Plate for additional movement speed and burst damage",
      ],
    },
  },
  {
    id: "2",
    name: "Vi",
    slug: "vi",
    description:
      "The Piltover Enforcer, Vi is a versatile fighter with strong single-target lockdown and good early game pressure.",
    tier: 1,
    winRate: 51.8,
    pickRate: 7.2,
    banRate: 3.1,
    rankChange: -1,
    patch: "15.10",
    counters: ["Xin Zhao", "Rek'Sai", "Nocturne"],
    counteredBy: ["Olaf", "Morgana", "Graves"],
    synergies: [
      { champion: "Yasuo", role: "Mid" },
      { champion: "Jinx", role: "ADC" },
      { champion: "Galio", role: "Mid" },
    ],
    difficulty: 4,
    earlyGameRating: 8,
    midGameRating: 7,
    lateGameRating: 5,
    aiAdvice: {
      earlyGame:
        "Start with a Red buff clear and look for early ganks at level 3. Your Q-E-W combo provides good burst damage and CC for successful ganks.",
      midGame:
        "Focus on securing objectives and picking off isolated targets. Your ultimate is perfect for locking down priority targets in skirmishes.",
      lateGame:
        "In team fights, use your ultimate to dive the backline and disrupt key carries. Be careful not to get kited after using your engage tools.",
      proTips: [
        "Charge your Q fully when ganking to maximize the distance and CC duration",
        "Use your E as an auto-attack reset for faster clear and more damage",
        "Your ultimate makes you unstoppable, use it to avoid CC",
        "Consider building Eclipse for damage or Divine Sunderer against tankier teams",
      ],
    },
  },
  {
    id: "3",
    name: "Kha'Zix",
    slug: "khazix",
    description:
      "The Voidreaver, Kha'Zix is an assassin jungler who excels at picking off isolated targets and snowballing the game.",
    tier: 1,
    winRate: 50.6,
    pickRate: 9.3,
    banRate: 5.8,
    rankChange: 0,
    patch: "15.10",
    counters: ["Rengar", "Rek'Sai", "Warwick"],
    counteredBy: ["Rammus", "Sejuani", "Zac"],
    synergies: [
      { champion: "Lux", role: "Support" },
      { champion: "Twisted Fate", role: "Mid" },
      { champion: "Ashe", role: "ADC" },
    ],
    difficulty: 6,
    earlyGameRating: 6,
    midGameRating: 8,
    lateGameRating: 7,
    aiAdvice: {
      earlyGame:
        "Focus on efficient clearing and look for isolated targets to gank. Invade the enemy jungle when you spot them on the opposite side of the map.",
      midGame:
        "Evolve Q first for faster clear and dueling potential. Look for picks before objectives and use your invisibility to set up ambushes.",
      lateGame:
        "In team fights, wait for key cooldowns before going in. Target isolated carries and use your evolved R to reposition between kills.",
      proTips: [
        "Always try to proc your passive and attack isolated targets for bonus damage",
        "Use your jump to escape after securing a kill in team fights",
        "Consider evolving W second for team fight utility or E for mobility",
        "Ward deep in enemy jungle to track and hunt down the enemy jungler",
      ],
    },
  },
  {
    id: "4",
    name: "Graves",
    slug: "graves",
    description:
      "The Outlaw, Graves is a ranged jungler with high damage output and good clear speed who can counter-jungle effectively.",
    tier: 2,
    winRate: 49.5,
    pickRate: 6.8,
    banRate: 2.4,
    rankChange: -3,
    patch: "15.10",
    counters: ["Vi", "Xin Zhao", "Trundle"],
    counteredBy: ["Kindred", "Kha'Zix", "Nidalee"],
    synergies: [
      { champion: "Leona", role: "Support" },
      { champion: "Orianna", role: "Mid" },
      { champion: "Renekton", role: "Top" },
    ],
    difficulty: 7,
    earlyGameRating: 7,
    midGameRating: 6,
    lateGameRating: 8,
    aiAdvice: {
      earlyGame:
        "Focus on efficient clearing and counter-jungling. Your strong dueling potential allows you to invade and contest scuttle crabs effectively.",
      midGame:
        "Prioritize farm and objectives over ganks unless there's a clear opportunity. Build towards Eclipse or Galeforce depending on the enemy team composition.",
      lateGame:
        "Position like an ADC in team fights, using your E to reposition and kite. Your smoke screen can disrupt enemy carries and create opportunities for your team.",
      proTips: [
        "Use terrain to bounce your auto-attacks for maximum damage",
        "Your E resets on hitting champions, use this for extended fights",
        "Smoke screen is powerful for zoning in choke points during objective fights",
        "Consider building lethality against squishies or bruiser items against tanks",
      ],
    },
  },
  {
    id: "5",
    name: "Viego",
    slug: "viego",
    description:
      "The Ruined King, Viego is a versatile skirmisher who can take over teamfights by possessing fallen enemies.",
    tier: 2,
    winRate: 50.2,
    pickRate: 8.1,
    banRate: 4.7,
    rankChange: 1,
    patch: "15.10",
    counters: ["Warwick", "Trundle", "Nocturne"],
    counteredBy: ["Rammus", "Poppy", "Volibear"],
    synergies: [
      { champion: "Diana", role: "Mid" },
      { champion: "Nautilus", role: "Support" },
      { champion: "Aatrox", role: "Top" },
    ],
    difficulty: 6,
    earlyGameRating: 6,
    midGameRating: 7,
    lateGameRating: 8,
    aiAdvice: {
      earlyGame:
        "Focus on full clearing and look for ganks with your W stun. Your level 3 ganks are strong, especially in lanes with follow-up CC.",
      midGame:
        "Prioritize skirmishes where you can get resets from possessions. Look to snowball your lead by securing objectives and invading the enemy jungle.",
      lateGame:
        "In team fights, focus on getting the first reset, then chain possessions to turn the tide. Target the most valuable enemies to possess based on the situation.",
      proTips: [
        "Use your E to gank from unexpected angles and for the attack speed boost",
        "When possessing an enemy, prioritize using their highest impact abilities first",
        "Your ultimate can be used as an execute or to dodge important abilities",
        "Build Blade of the Ruined King first for strong dueling potential",
      ],
    },
  },
  {
    id: "6",
    name: "Kayn",
    slug: "kayn",
    description:
      "The Shadow Reaper, Kayn can transform into either Rhaast (Red) for tanky sustain or Shadow Assassin (Blue) for burst damage.",
    tier: 2,
    winRate: 49.8,
    pickRate: 10.2,
    banRate: 6.3,
    rankChange: 0,
    patch: "15.10",
    counters: ["Kindred", "Lee Sin", "Kha'Zix"],
    counteredBy: ["Warwick", "Udyr", "Trundle"],
    synergies: [
      { champion: "Malphite", role: "Top" },
      { champion: "Lulu", role: "Support" },
      { champion: "Syndra", role: "Mid" },
    ],
    difficulty: 7,
    earlyGameRating: 5,
    midGameRating: 7,
    lateGameRating: 9,
    aiAdvice: {
      earlyGame:
        "Focus on efficient clearing and collecting orbs for your transformation. Use your E to gank through walls and surprise enemies.",
      midGame:
        "Choose your form based on the enemy team composition: Red for tanky teams, Blue for squishy teams. Prioritize objectives and look for picks.",
      lateGame:
        "As Red Kayn, engage and disrupt the enemy team while sustaining through damage. As Blue Kayn, look for flanks to eliminate priority targets.",
      proTips: [
        "Use your E to scout and gather information about the enemy jungle",
        "Your Q can be used to hop over small walls for faster clear",
        "Red Kayn excels in extended fights, while Blue Kayn wants to get in and out quickly",
        "Consider your team's needs when choosing your form, not just the enemy composition",
      ],
    },
  },
  {
    id: "7",
    name: "Kindred",
    slug: "kindred",
    description:
      "The Eternal Hunters, Kindred is a ranged marksman jungler who scales exceptionally well with marks collected throughout the game.",
    tier: 3,
    winRate: 48.7,
    pickRate: 5.4,
    banRate: 1.8,
    rankChange: 2,
    patch: "15.10",
    counters: ["Graves", "Kha'Zix", "Rengar"],
    counteredBy: ["Warwick", "Rammus", "Hecarim"],
    synergies: [
      { champion: "Taric", role: "Support" },
      { champion: "Zilean", role: "Mid" },
      { champion: "Ornn", role: "Top" },
    ],
    difficulty: 8,
    earlyGameRating: 6,
    midGameRating: 7,
    lateGameRating: 9,
    aiAdvice: {
      earlyGame:
        "Focus on efficient clearing and securing your marked camps. Coordinate with your team to contest enemy jungle marks when possible.",
      midGame:
        "Prioritize objectives and look for skirmishes where your ultimate can turn the tide. Continue collecting marks to increase your range and damage.",
      lateGame:
        "Position like an ADC in team fights, using your ultimate to deny enemy burst or save key allies. With enough marks, you become one of the strongest late-game carries.",
      proTips: [
        "Use your Q over walls to kite jungle camps and save health",
        "Your W slows enemies, making it easier to land your E follow-up",
        "Time your ultimate carefully to deny enemy executes or ultimates",
        "Prioritize marks on Scuttle Crabs and enemy champions for faster scaling",
      ],
    },
  },
  {
    id: "8",
    name: "Lee Sin",
    slug: "lee-sin",
    description:
      "The Blind Monk, Lee Sin is a highly mobile fighter with strong early game pressure and playmaking potential.",
    tier: 3,
    winRate: 47.5,
    pickRate: 11.3,
    banRate: 5.2,
    rankChange: -2,
    patch: "15.10",
    counters: ["Udyr", "Trundle", "Warwick"],
    counteredBy: ["Kha'Zix", "Graves", "Kindred"],
    synergies: [
      { champion: "Yasuo", role: "Mid" },
      { champion: "Thresh", role: "Support" },
      { champion: "Gnar", role: "Top" },
    ],
    difficulty: 9,
    earlyGameRating: 9,
    midGameRating: 7,
    lateGameRating: 5,
    aiAdvice: {
      earlyGame:
        "Focus on aggressive early ganks and invades. Your mobility and dueling potential make you one of the strongest early game junglers.",
      midGame:
        "Look for picks and skirmishes around objectives. Your kick can create game-changing plays by isolating key targets or insec'ing carries into your team.",
      lateGame:
        "Transition to more of a peeling role for your carries as your damage falls off. Look for creative kick angles to disrupt the enemy team.",
      proTips: [
        "Practice ward-hopping (W to wards) for mobility and escapes",
        "Your E reveals invisible units, use it against champions like Shaco or Kha'Zix",
        "Insec combo: Q > Q > Ward behind > W > R to kick enemy towards your team",
        "Consider building more tanky in the late game to remain relevant",
      ],
    },
  },
]

export function getJungleChampions() {
  return championsData
}

export function getTopJunglers(limit = 6) {
  return championsData.sort((a, b) => b.winRate - a.winRate).slice(0, limit)
}

export function getChampionData(slug: string) {
  return championsData.find((champion) => champion.slug === slug)
}
