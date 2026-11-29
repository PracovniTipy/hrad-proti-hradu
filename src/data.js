/* ==========================================================================
   Castle Merge: Demon Siege — herní data (jednotky, svět, odměny)
   ========================================================================== */
'use strict';

const TIERS = [
  // name EN, name CS, dmg, rate (shots/s), range, projectile, color
  { en: 'Peasant',      cs: 'Rolník',        dmg: 6,     rate: 1.0, proj: 'stone',  weapon: 'pitchfork' },
  { en: 'Spearman',     cs: 'Kopiník',       dmg: 14,    rate: 1.0, proj: 'spear',  weapon: 'spear' },
  { en: 'Archer',       cs: 'Lučištník',     dmg: 30,    rate: 1.25, proj: 'arrow', weapon: 'bow' },
  { en: 'Knight',       cs: 'Rytíř',         dmg: 62,    rate: 1.1, proj: 'slash',  weapon: 'sword' },
  { en: 'Crossbowman',  cs: 'Kušiník',       dmg: 125,   rate: 1.2, proj: 'bolt',   weapon: 'crossbow' },
  { en: 'Paladin',      cs: 'Paladin',       dmg: 250,   rate: 1.1, proj: 'holy',   weapon: 'hammer' },
  { en: 'Battle Mage',  cs: 'Bitevní mág',   dmg: 500,   rate: 1.0, proj: 'orb',    weapon: 'staff' },
  { en: 'Templar',      cs: 'Templář',       dmg: 1000,  rate: 1.15, proj: 'holy',  weapon: 'greatsword' },
  { en: 'Frost Warden', cs: 'Mrazivý strážce', dmg: 2000, rate: 1.1, proj: 'ice',   weapon: 'halberd' },
  { en: 'Flame Lord',   cs: 'Pán plamenů',   dmg: 4100,  rate: 1.1, proj: 'fire',   weapon: 'flamesword' },
  { en: 'Storm King',   cs: 'Král bouří',    dmg: 8400,  rate: 1.2, proj: 'bolt2',  weapon: 'trident' },
  { en: 'Dragon Lord',  cs: 'Dračí lord',    dmg: 17500, rate: 1.25, proj: 'dragon', weapon: 'dragonlance' }
];

/* Dvě větve vojáků: mečovníci (krátký dosah, stojí před hradbou a zastaví démony)
   a střelci (dlouhý dosah, za hradbou). Síla podle úrovně je v TIERS. */
const MELEE = [
  { en: 'Militia', cs: 'Domobranec', w: 0 }, { en: 'Swordsman', cs: 'Mečovník', w: 3 }, { en: 'Knight', cs: 'Rytíř', w: 3 },
  { en: 'Champion', cs: 'Šampion', w: 5 }, { en: 'Paladin', cs: 'Paladin', w: 5 }, { en: 'Templar', cs: 'Templář', w: 7 },
  { en: 'Warlord', cs: 'Vojevůdce', w: 7 }, { en: 'Crusader', cs: 'Křižák', w: 7 }, { en: 'Frost Knight', cs: 'Mrazivý rytíř', w: 8 },
  { en: 'Flame Knight', cs: 'Ohnivý rytíř', w: 9 }, { en: 'Storm Knight', cs: 'Bouřný rytíř', w: 9 }, { en: 'Dragon Knight', cs: 'Dračí rytíř', w: 11 }
];
const RANGED = [
  { en: 'Hunter', cs: 'Lovec', w: 2, proj: 'stone' }, { en: 'Archer', cs: 'Lučištník', w: 2, proj: 'arrow' }, { en: 'Longbowman', cs: 'Dlouholukař', w: 2, proj: 'arrow' },
  { en: 'Crossbowman', cs: 'Kušiník', w: 4, proj: 'bolt' }, { en: 'Arbalest', cs: 'Arbalestník', w: 4, proj: 'bolt' }, { en: 'Battle Mage', cs: 'Bitevní mág', w: 6, proj: 'orb' },
  { en: 'Ranger', cs: 'Hraničář', w: 2, proj: 'arrow' }, { en: 'Holy Archer', cs: 'Svatý lučištník', w: 2, proj: 'holy' }, { en: 'Frost Mage', cs: 'Mrazivý mág', w: 6, proj: 'ice' },
  { en: 'Fire Mage', cs: 'Ohnivý mág', w: 6, proj: 'fire' }, { en: 'Storm Mage', cs: 'Mág bouří', w: 10, proj: 'bolt2' }, { en: 'Dragon Archer', cs: 'Dračí lučištník', w: 4, proj: 'dragon' }
];
TIERS.forEach((T, i) => { T.en = MELEE[i].en + ' / ' + RANGED[i].en; T.cs = MELEE[i].cs + ' / ' + RANGED[i].cs; });
function unitName(kind, tier) { return N((kind === 'melee' ? MELEE : RANGED)[tier]); }

/* Skiny: pro každý typ vojáka 5 variant (barvy brnění, pláště, chocholu) */
const SKIN_SETS = [
  // běžná
  { id: 'classic',  en: 'Classic',     cs: 'Klasika',        rar: 0, armor: '#b9c3cf', cloth: '#2f6fd6', plume: '#e8473c', skin: '#f3c9a0' },
  // vzácné
  { id: 'forest',   en: 'Forest',      cs: 'Lesní',          rar: 1, armor: '#8fa37a', cloth: '#2e8a45', plume: '#f1d24b', skin: '#f3c9a0' },
  { id: 'crimson',  en: 'Crimson',     cs: 'Karmínový',      rar: 1, armor: '#c9c3c0', cloth: '#c62f3a', plume: '#ffffff', skin: '#f0c49a' },
  { id: 'desert',   en: 'Desert',      cs: 'Pouštní',        rar: 1, armor: '#d8c08a', cloth: '#c98a3a', plume: '#3aa0a0', skin: '#c98b62' },
  { id: 'ocean',    en: 'Ocean',       cs: 'Oceánský',       rar: 1, armor: '#a8c8d8', cloth: '#1f7aa8', plume: '#7fe0ff', skin: '#f3c9a0' },
  { id: 'rose',     en: 'Rose',        cs: 'Růžový',         rar: 1, armor: '#e8d0d8', cloth: '#d84a8a', plume: '#ffd0e8', skin: '#f6d0b0' },
  { id: 'viking',   en: 'Viking',      cs: 'Vikingský',      rar: 1, armor: '#9a9aa0', cloth: '#6b4a2a', plume: '#e8e0c8', skin: '#f0c8a0' },
  // epické
  { id: 'royal',    en: 'Royal',       cs: 'Královský',      rar: 2, armor: '#d9dde6', cloth: '#7a3bd1', plume: '#ffffff', skin: '#e9b98f' },
  { id: 'shadow',   en: 'Shadow',      cs: 'Stínový',        rar: 2, armor: '#4b4f5c', cloth: '#1d1f2b', plume: '#9b5cff', skin: '#d8a982' },
  { id: 'frost',    en: 'Frost',       cs: 'Mrazivý',        rar: 2, armor: '#d8f0ff', cloth: '#3aa6e0', plume: '#ffffff', skin: '#f6dcc8' },
  { id: 'emerald',  en: 'Emerald',     cs: 'Smaragdový',     rar: 2, armor: '#bfe8d0', cloth: '#14946a', plume: '#ffd23f', skin: '#e9b98f' },
  { id: 'samurai',  en: 'Samurai',     cs: 'Samurajský',     rar: 2, armor: '#2a2a32', cloth: '#b3202a', plume: '#f4d06a', skin: '#f0c8a0' },
  { id: 'sunset',   en: 'Sunset',      cs: 'Západ slunce',   rar: 2, armor: '#f0c8a0', cloth: '#ff7a3a', plume: '#a03ad8', skin: '#f3c9a0' },
  { id: 'pirate',   en: 'Pirate',      cs: 'Pirátský',       rar: 2, armor: '#a08a6a', cloth: '#1f2a4a', plume: '#e8473c', skin: '#d8a070' },
  // legendární
  { id: 'inferno',  en: 'Inferno',     cs: 'Pekelný',        rar: 3, armor: '#6e2a1f', cloth: '#ff6a1a', plume: '#ffd23f', skin: '#c98b62' },
  { id: 'celestial',en: 'Celestial',   cs: 'Nebeský',        rar: 3, armor: '#f4f6ff', cloth: '#4a6aff', plume: '#ffe27a', skin: '#f6dcc8' },
  { id: 'obsidian', en: 'Obsidian',    cs: 'Obsidiánový',    rar: 3, armor: '#1a1420', cloth: '#5a1aa0', plume: '#ff3d6e', skin: '#c8a890' },
  { id: 'storm',    en: 'Storm',       cs: 'Bouřkový',       rar: 3, armor: '#8fa8d8', cloth: '#26306a', plume: '#7fe8ff', skin: '#e8c8a8' },
  { id: 'jade',     en: 'Jade Emperor',cs: 'Nefritový císař',rar: 3, armor: '#8fe0b8', cloth: '#0f6a4a', plume: '#ffcf3f', skin: '#f0c8a0' },
  { id: 'dragon',   en: 'Dragonscale', cs: 'Dračí šupina',   rar: 3, armor: '#a8262f', cloth: '#2a0a10', plume: '#ffb03a', skin: '#e0b090' }
];
const WALL_SKINS = [
  { id: 'stone',  en: 'Stone Wall',  cs: 'Kamenná hradba',  rar: 0, a: '#8d8f99', b: '#6b6d78' },
  { id: 'sand',   en: 'Sandstone',   cs: 'Pískovcová',      rar: 1, a: '#d9b77a', b: '#b8945a' },
  { id: 'ice',    en: 'Ice Bastion', cs: 'Ledová bašta',    rar: 2, a: '#bfe6ff', b: '#86c3ea' },
  { id: 'obsid',  en: 'Obsidian',    cs: 'Obsidiánová',     rar: 3, a: '#3a3045', b: '#241c2e' },
  { id: 'jade',   en: 'Jade Keep',   cs: 'Nefritová',       rar: 3, a: '#59c09a', b: '#2f8f6d' }
];
const MERGE_FX = [
  { id: 'spark', en: 'Sparks',     cs: 'Jiskry',      rar: 0, c: ['#ffffff', '#ffe27a'] },
  { id: 'leaf',  en: 'Leaves',     cs: 'Listí',       rar: 1, c: ['#7fdc5a', '#3fa63a'] },
  { id: 'frost', en: 'Frost',      cs: 'Jinovatka',   rar: 2, c: ['#d6f3ff', '#6cc6ff'] },
  { id: 'flame', en: 'Flames',     cs: 'Plameny',     rar: 2, c: ['#ffb33a', '#ff4b1f'] },
  { id: 'void',  en: 'Void',       cs: 'Prázdnota',   rar: 3, c: ['#c58bff', '#5b2bd1'] }
];
const AVATARS = ['🛡️', '⚔️', '🏹', '🐉', '🔥', '❄️', '⚡', '👑', '🦁', '🐺', '🦅', '💀'];
const FRAMES = [
  { id: 'wood',   en: 'Wood',    cs: 'Dřevo',    rar: 0, c: '#8a5a2b' },
  { id: 'silver', en: 'Silver',  cs: 'Stříbro',  rar: 1, c: '#c9d1dc' },
  { id: 'ruby',   en: 'Ruby',    cs: 'Rubín',    rar: 2, c: '#e0344f' },
  { id: 'sapph',  en: 'Sapphire',cs: 'Safír',    rar: 2, c: '#2f7bff' },
  { id: 'season1',en: 'Demon Hunter', cs: 'Lovec démonů', rar: 3, c: '#ff5a1f' }
];
const RARITY = [
  { en: 'Common', cs: 'Běžná', c: '#9aa4b2' },
  { en: 'Rare', cs: 'Vzácná', c: '#3d8bff' },
  { en: 'Epic', cs: 'Epická', c: '#a24bff' },
  { en: 'Legendary', cs: 'Legendární', c: '#ff8a1f' }
];

/* Hrdinové – stojí na hradbě, mají pasivní bonus + aktivní úder */
const HEROES = [
  { id: 'aldric', en: 'Sir Aldric',   cs: 'Sir Aldric',    rar: 0, icon: '🛡️', col: '#2f6fd6', pas: 'wall', en_d: '+{v}% wall HP', cs_d: '+{v} % životů hradby', base: 10, step: 4 },
  { id: 'lyra',   en: 'Ranger Lyra',  cs: 'Hraničářka Lyra', rar: 1, icon: '🏹', col: '#2e8a45', pas: 'rate', en_d: '+{v}% attack speed', cs_d: '+{v} % rychlost útoku', base: 6, step: 2 },
  { id: 'borin',  en: 'Borin Goldbeard', cs: 'Borin Zlatovous', rar: 1, icon: '💰', col: '#c58a1a', pas: 'gold', en_d: '+{v}% gold from demons', cs_d: '+{v} % zlata z démonů', base: 10, step: 4 },
  { id: 'magnus', en: 'Archmage Magnus', cs: 'Arcimág Magnus', rar: 2, icon: '🔮', col: '#7a3bd1', pas: 'ability', en_d: '-{v}% ability cooldown', cs_d: '-{v} % nabíjení schopností', base: 8, step: 2 },
  { id: 'freya',  en: 'Freya Frostborn', cs: 'Freya Mrazivá', rar: 2, icon: '❄️', col: '#3aa6e0', pas: 'slow', en_d: 'Demons {v}% slower', cs_d: 'Démoni o {v} % pomalejší', base: 5, step: 1.5 },
  { id: 'ragnar', en: 'Ragnar the Bold', cs: 'Ragnar Odvážný', rar: 2, icon: '🪓', col: '#b33a2a', pas: 'dmg', en_d: '+{v}% soldier damage', cs_d: '+{v} % poškození vojáků', base: 6, step: 2 },
  { id: 'seraph', en: 'Seraphine',    cs: 'Serafína',      rar: 3, icon: '✨', col: '#e8c65a', pas: 'crit', en_d: '{v}% critical hit chance', cs_d: '{v} % šance na kritický zásah', base: 8, step: 2 },
  { id: 'drakon', en: 'Drakon',       cs: 'Drakon',        rar: 3, icon: '🐉', col: '#ff5a1f', pas: 'spawn', en_d: '{v}% chance to recruit +1 tier', cs_d: '{v} % šance naverbovat o úroveň výš', base: 8, step: 2.5 }
];
const HERO_CARDS_NEED = [0, 10, 20, 40, 80, 150, 250, 400, 600, 900]; // karty na další úroveň

/* Světy */
const WORLDS = [
  { en: 'Whispering Forest', cs: 'Šeptající les',   sky: ['#7ec8ff', '#d6f0ff'], ground: ['#5fae4a', '#3f8a35'], deco: 'tree',   boss: { en: 'Thornfang', cs: 'Trnozub' } },
  { en: 'Iron Hills',        cs: 'Železné kopce',   sky: ['#9cc9e8', '#e8f2f8'], ground: ['#8fae5a', '#6b8a3f'], deco: 'rock',   boss: { en: 'Grimhorn', cs: 'Pochmurný roh' } },
  { en: 'Scorched Desert',   cs: 'Spálená poušť',   sky: ['#ffc77a', '#ffe9c2'], ground: ['#e2b768', '#c4954a'], deco: 'cactus', boss: { en: 'Sand Tyrant', cs: 'Písečný tyran' } },
  { en: 'Frozen Peaks',      cs: 'Zamrzlé štíty',   sky: ['#a9d8ff', '#eef8ff'], ground: ['#e8f4ff', '#bcd9ef'], deco: 'pine',   boss: { en: 'Frost Wyrm', cs: 'Mrazivý drak' } },
  { en: 'Misty Swamp',       cs: 'Mlžná bažina',    sky: ['#9fb8a8', '#dde8df'], ground: ['#6f8f55', '#4d6a3c'], deco: 'reed',   boss: { en: 'Bog Hag', cs: 'Bažinná zrůda' } },
  { en: 'Crystal Caves',     cs: 'Křišťálové jeskyně', sky: ['#4b3f73', '#8f7cc2'], ground: ['#5c4f86', '#3e3462'], deco: 'crystal', boss: { en: 'Prism Golem', cs: 'Hranolový golem' } },
  { en: 'Haunted Ruins',     cs: 'Strašidelné ruiny', sky: ['#5d6b8a', '#a9b4cc'], ground: ['#6b6f62', '#4c5046'], deco: 'ruin',   boss: { en: 'Lich King', cs: 'Král liche' } },
  { en: 'Volcano Rim',       cs: 'Okraj sopky',     sky: ['#8a3b2b', '#e88a4a'], ground: ['#5a3b30', '#3b2620'], deco: 'lava',   boss: { en: 'Magma Titan', cs: 'Magmový titán' } },
  { en: 'Abyss Gate',        cs: 'Brána propasti',  sky: ['#2a1f3d', '#6b3f7a'], ground: ['#3d2b47', '#271a30'], deco: 'spike',  boss: { en: 'Void Herald', cs: 'Hlasatel prázdnoty' } },
  { en: 'Infernal Throne',   cs: 'Pekelný trůn',    sky: ['#3d0f10', '#a3301f'], ground: ['#4a1a17', '#2b0d0c'], deco: 'skull',  boss: { en: 'Demon King Azgoth', cs: 'Démonský král Azgoth' } }
];
const LEVELS_PER_WORLD = 10;
const TOTAL_LEVELS = WORLDS.length * LEVELS_PER_WORLD;

/* Typy démonů */
const DEMONS = {
  imp:    { en: 'Imp',      hp: 1.0, spd: 46, dmg: 6,  size: 26, gold: 1.0, col: '#e0443a' },
  runner: { en: 'Runner',   hp: 0.6, spd: 88, dmg: 5,  size: 22, gold: 1.0, col: '#ff7a2f' },
  brute:  { en: 'Brute',    hp: 3.2, spd: 30, dmg: 16, size: 40, gold: 2.2, col: '#9b2a2a' },
  flyer:  { en: 'Bat',      hp: 0.8, spd: 64, dmg: 6,  size: 24, gold: 1.2, col: '#7a3bd1', fly: true },
  shaman: { en: 'Shaman',   hp: 1.6, spd: 38, dmg: 7,  size: 30, gold: 2.0, col: '#2fae8a', heal: true },
  shield: { en: 'Shieldbearer', hp: 2.4, spd: 34, dmg: 10, size: 34, gold: 1.8, col: '#5b6170', armor: 0.5 },
  boss:   { en: 'Boss',     hp: 28,  spd: 22, dmg: 45, size: 72, gold: 25,  col: '#5a0d12', boss: true }
};

/* Schopnosti */
const ABILITIES = [
  { id: 'rain',   icon: '🏹', en: 'Arrow Rain', cs: 'Déšť šípů', cd: 14 },
  { id: 'fire',   icon: '☄️', en: 'Fireball',   cs: 'Ohnivá koule', cd: 18 },
  { id: 'freeze', icon: '❄️', en: 'Freeze',     cs: 'Zamrazení', cd: 22 },
  { id: 'shield', icon: '🛡️', en: 'Shield',     cs: 'Štít', cd: 26 }
];

/* Vylepšení mezi úrovněmi (zlato) */
const UPGRADES = [
  { id: 'wall',     icon: '🧱', en: 'Wall',      cs: 'Hradba',   max: 30, base: 120, mult: 1.32, en_d: 'Wall HP +8%/lvl', cs_d: 'Životy hradby +8 %/úr.' },
  { id: 'barracks', icon: '⚔️', en: 'Barracks',  cs: 'Kasárna',  max: 15, base: 200, mult: 1.45, en_d: 'Soldier damage +2%/lvl (max +30%)', cs_d: 'Poškození vojáků +2 %/úr. (max +30 %)' },
  { id: 'forge',    icon: '⚒️', en: 'Forge',     cs: 'Kovárna',  max: 20, base: 260, mult: 1.4,  en_d: '+2%/lvl chance to recruit +1 tier', cs_d: '+2 %/úr. šance naverbovat o úroveň výš' },
  { id: 'tower',    icon: '🗼', en: 'Towers',    cs: 'Věže',     max: 25, base: 180, mult: 1.36, en_d: 'Wall towers shoot demons', cs_d: 'Věže na hradbě střílí démony' },
  { id: 'treasury', icon: '💰', en: 'Treasury',  cs: 'Pokladnice', max: 25, base: 150, mult: 1.38, en_d: '+5%/lvl gold & offline income', cs_d: '+5 %/úr. zlata a příjmu offline' },
  { id: 'recruit',  icon: '📯', en: 'Recruiting', cs: 'Nábor',   max: 20, base: 140, mult: 1.35, en_d: 'Soldiers 2%/lvl cheaper', cs_d: 'Vojáci o 2 %/úr. levnější' }
];

/* Truhly */
const CHESTS = {
  wood:   { en: 'Wooden Chest',    cs: 'Dřevěná truhla',   col: '#a8692f', gold: [150, 300],  gems: [0, 5],    cards: 4,  skin: 0.04, rar: [0.85, 0.15, 0, 0] },
  silver: { en: 'Silver Chest',    cs: 'Stříbrná truhla',  col: '#c9d1dc', gold: [400, 800],  gems: [5, 15],   cards: 10, skin: 0.10, rar: [0.6, 0.32, 0.08, 0] },
  gold:   { en: 'Royal Chest',     cs: 'Královská truhla', col: '#ffcf3f', gold: [1200, 2200], gems: [15, 40], cards: 25, skin: 0.25, rar: [0.3, 0.45, 0.2, 0.05] },
  legend: { en: 'Legendary Chest', cs: 'Legendární truhla', col: '#ff8a1f', gold: [4000, 7000], gems: [60, 120], cards: 60, skin: 0.6, rar: [0, 0.35, 0.4, 0.25] }
};

/* Denní odměna – 7 dní */
const DAILY = [
  { gold: 300 }, { gems: 20 }, { chest: 'wood' }, { gold: 800 }, { gems: 40 }, { chest: 'silver' }, { chest: 'gold', gems: 60 }
];

/* Kolo štěstí */
const WHEEL = [
  { gold: 200, w: 22 }, { gems: 10, w: 16 }, { gold: 500, w: 16 }, { chest: 'wood', w: 14 },
  { gems: 30, w: 9 },  { gold: 1200, w: 10 }, { chest: 'silver', w: 9 }, { gems: 100, w: 4 }
];

/* Úkoly */
const QUEST_POOL_DAILY = [
  { id: 'kill',   n: 150, en: 'Defeat {n} demons', cs: 'Poraz {n} démonů', rew: { gold: 400, bp: 120 } },
  { id: 'merge',  n: 40,  en: 'Merge {n} times', cs: 'Spoj vojáky {n}×', rew: { gems: 10, bp: 120 } },
  { id: 'win',    n: 3,   en: 'Win {n} levels', cs: 'Vyhraj {n} úrovně', rew: { chest: 'wood', bp: 150 } },
  { id: 'ability',n: 8,   en: 'Use abilities {n} times', cs: 'Použij schopnosti {n}×', rew: { gold: 500, bp: 100 } },
  { id: 'boss',   n: 2,   en: 'Defeat {n} bosses', cs: 'Poraz {n} bosse', rew: { gems: 15, bp: 150 } },
  { id: 'buy',    n: 60,  en: 'Recruit {n} soldiers', cs: 'Naverbuj {n} vojáků', rew: { gold: 350, bp: 100 } },
  { id: 'tier',   n: 6,   en: 'Create a tier {n} soldier', cs: 'Vytvoř vojáka úrovně {n}', rew: { gems: 12, bp: 120 } }
];
const QUEST_POOL_WEEKLY = [
  { id: 'kill',   n: 2500, en: 'Defeat {n} demons', cs: 'Poraz {n} démonů', rew: { chest: 'silver', bp: 600 } },
  { id: 'win',    n: 20,   en: 'Win {n} levels', cs: 'Vyhraj {n} úrovní', rew: { gems: 80, bp: 700 } },
  { id: 'boss',   n: 12,   en: 'Defeat {n} bosses', cs: 'Poraz {n} bossů', rew: { chest: 'gold', bp: 800 } },
  { id: 'endless',n: 30,   en: 'Reach wave {n} in Endless', cs: 'Dosáhni vlny {n} v Nekonečném režimu', rew: { gems: 60, bp: 600 } },
  { id: 'merge',  n: 500,  en: 'Merge {n} times', cs: 'Spoj vojáky {n}×', rew: { gold: 5000, bp: 600 } }
];

/* Úspěchy – 3 stupně */
const ACHIEVEMENTS = [
  { id: 'kills',  st: 'kills',  t: [500, 10000, 100000], en: 'Demon Slayer', cs: 'Přemožitel démonů', en_d: 'Defeat {n} demons', cs_d: 'Poraz {n} démonů' },
  { id: 'merges', st: 'merges', t: [100, 2000, 20000],   en: 'Master Merger', cs: 'Mistr spojování', en_d: 'Merge {n} times', cs_d: 'Spoj {n}×' },
  { id: 'levels', st: 'levelsWon', t: [10, 50, 100],     en: 'Conqueror', cs: 'Dobyvatel', en_d: 'Win {n} levels', cs_d: 'Vyhraj {n} úrovní' },
  { id: 'bosses', st: 'bosses', t: [5, 30, 100],         en: 'Boss Hunter', cs: 'Lovec bossů', en_d: 'Defeat {n} bosses', cs_d: 'Poraz {n} bossů' },
  { id: 'tier',   st: 'maxTier',t: [6, 9, 12],           en: 'Legend Forger', cs: 'Kovář legend', en_d: 'Create a tier {n} soldier', cs_d: 'Vytvoř vojáka úrovně {n}' },
  { id: 'endless',st: 'bestEndless', t: [15, 40, 80],    en: 'Unbreakable', cs: 'Nezlomný', en_d: 'Reach wave {n} in Endless', cs_d: 'Dosáhni vlny {n} v Nekonečném' },
  { id: 'chests', st: 'chests', t: [10, 75, 300],        en: 'Treasure Hunter', cs: 'Lovec pokladů', en_d: 'Open {n} chests', cs_d: 'Otevři {n} truhel' },
  { id: 'abil',   st: 'abilities', t: [25, 300, 2000],   en: 'Spellcaster', cs: 'Kouzelník', en_d: 'Use abilities {n} times', cs_d: 'Použij schopnosti {n}×' },
  { id: 'stars',  st: 'stars',  t: [30, 150, 300],       en: 'Perfectionist', cs: 'Perfekcionista', en_d: 'Earn {n} stars', cs_d: 'Získej {n} hvězd' },
  { id: 'days',   st: 'loginDays', t: [3, 14, 60],       en: 'Loyal Defender', cs: 'Věrný obránce', en_d: 'Play on {n} different days', cs_d: 'Hraj {n} různých dní' }
];
const ACH_REWARD = [{ gems: 10 }, { gems: 40 }, { gems: 150 }];

/* Battle pass – 50 úrovní, 1000 bodů na úroveň */
const BP_XP = 1000;
const BP_LEVELS = 50;
function bpReward(lv, premium) {
  // lv 1..50
  if (!premium) {
    if (lv % 10 === 0) return { chest: 'gold' };
    if (lv % 5 === 0) return { chest: 'silver' };
    if (lv % 3 === 0) return { gems: 15 };
    return { gold: 250 + lv * 40 };
  }
  if (lv === 50) return { hero: 'drakon', cards: 50, frame: 'season1' };
  if (lv === 25) return { skin: 'dragon:9:melee' };
  if (lv === 35) return { skin: 'dragon:9:ranged' };
  if (lv === 40) return { wall: 'obsid' };
  if (lv === 15) return { fx: 'void' };
  if (lv % 10 === 0) return { chest: 'legend' };
  if (lv % 5 === 0) return { chest: 'gold' };
  if (lv % 2 === 0) return { gems: 30 };
  return { cards: 15 };
}

/* Obchod */
const SHOP_GEMS = [
  { id: 'gems_s',  gems: 120,  price: '0,99 €', bonus: 0 },
  { id: 'gems_m',  gems: 650,  price: '4,99 €', bonus: 10 },
  { id: 'gems_l',  gems: 1400, price: '9,99 €', bonus: 20 },
  { id: 'gems_xl', gems: 3800, price: '24,99 €', bonus: 35 },
  { id: 'gems_xxl',gems: 8500, price: '49,99 €', bonus: 50, best: true }
];
const SHOP_GOLD = [
  { gold: 2000,  gems: 20 }, { gold: 11000, gems: 100 }, { gold: 60000, gems: 500 }
];
const STARTER_PACK = { id: 'starter', price: '1,99 €', gems: 300, gold: 5000, chest: 'gold', hero: 'ragnar' };
const PREMIUM_PASS = { id: 'bp_premium', price: '4,99 €' };
const NO_ADS = { id: 'no_ads', price: '2,99 €' };
