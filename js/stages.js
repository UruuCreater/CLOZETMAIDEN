// ステージ定義（背景タイル・出現敵テーブル・ボス・ドロップ率）

export const STAGES = [
  {
    id: "meadow",
    name: "Stage 1: はじまりの草原",
    shortName: "はじまりの草原",
    theme: "meadow",
    weakElements: ["fire", "wind"],
    desc: "スライムとコウモリが棲む草原。ボス全2戦！3分でキングスライム降臨！",
    bossTime: 180,
    eliteTimes: [40, 130],
    requiredAchievements: 0,
    stagePower: 1.0,
    tileColors: {
      base: "#4c8c58",
      alt: "#458250",
      accent1: "#64ad6b",
      detail1: "#ffd1e3",
      detail2: "#fef08a",
    },
    spawnIntervalBase: 1.25,
    spawnIntervalMin: 0.42,
    maxEnemies: 55,
    enemies: [
      { kind: "slime", variant: "blue", weight: 50, minTime: 0 },
      { kind: "slime", variant: "green", weight: 30, minTime: 15 },
      { kind: "bat", variant: "purple", weight: 35, minTime: 25 },
      { kind: "slime", variant: "pink", weight: 20, minTime: 55 },
    ],
    bosses: [
      { time: 90, kind: "king_slime", variant: "emerald", name: "👑 エメラルド・キングスライム", hp: 550, atk: 14, speed: 72, goldReward: 80 },
      { time: 180, kind: "king_slime", variant: "royal", name: "👑 キングスライム", hp: 950, atk: 17, speed: 80, goldReward: 140 },
    ],
    boss: {
      kind: "king_slime",
      variant: "royal",
      name: "👑 キングスライム",
      hp: 950,
      atk: 17,
      speed: 80,
      goldReward: 140,
    },
    rarityWeights: {
      common: 44,
      uncommon: 34,
      rare: 16,
      epic: 5,
      legendary: 1,
    },
    dropSeries: ["adventurer", "casual", "ranger", "cheer"],
    dropWeapons: ["dagger", "sword", "spear", "candy_hammer"],
  },
  {
    id: "twilight_forest",
    name: "Stage 2: 黄昏の森",
    shortName: "黄昏の森",
    theme: "forest",
    weakElements: ["fire"],
    desc: "ゴブリンとオオカミが迫る夕暮れの森。ボス全2戦！最奥に老木トレント！",
    bossTime: 200,
    eliteTimes: [45, 145],
    requiredAchievements: 3,
    stagePower: 1.45,
    tileColors: {
      base: "#3d543c",
      alt: "#354a35",
      accent1: "#587344",
      detail1: "#d97736",
      detail2: "#f59e0b",
    },
    spawnIntervalBase: 1.05,
    spawnIntervalMin: 0.36,
    maxEnemies: 65,
    enemies: [
      { kind: "goblin", variant: "forest", weight: 45, minTime: 0 },
      { kind: "wolf", variant: "ash", weight: 32, minTime: 15 },
      { kind: "goblin", variant: "dark", weight: 28, minTime: 40 },
      { kind: "wolf", variant: "crimson", weight: 24, minTime: 70 },
    ],
    bosses: [
      { time: 100, kind: "treant", variant: "autumn", name: "🍂 紅葉のトレント", hp: 1150, atk: 20, speed: 62, goldReward: 160 },
      { time: 200, kind: "treant", variant: "ancient", name: "🌳 老木トレント", hp: 1800, atk: 24, speed: 68, goldReward: 260 },
    ],
    boss: {
      kind: "treant",
      variant: "ancient",
      name: "🌳 老木トレント",
      hp: 1800,
      atk: 24,
      speed: 68,
      goldReward: 260,
    },
    rarityWeights: {
      common: 24,
      uncommon: 34,
      rare: 26,
      epic: 12,
      legendary: 4,
    },
    dropSeries: ["kunoichi", "miko", "china", "jiangshi"],
    dropWeapons: ["greatsword", "kunai", "sakura_katana", "dragon_guandao", "onusa_wand"],
  },
  {
    id: "crystal_cave",
    name: "Stage 3: クリスタル洞窟",
    shortName: "クリスタル洞窟",
    theme: "cave",
    weakElements: ["thunder"],
    desc: "骨弾スケルトンとゴーレムの洞窟。ボス全3戦！最奥にクリスタルドラゴン！",
    bossTime: 270,
    eliteTimes: [40, 130, 220],
    requiredAchievements: 6,
    stagePower: 1.95,
    tileColors: {
      base: "#2c2442",
      alt: "#251e38",
      accent1: "#3e335c",
      detail1: "#38bdf8",
      detail2: "#c084fc",
    },
    spawnIntervalBase: 0.95,
    spawnIntervalMin: 0.32,
    maxEnemies: 75,
    enemies: [
      { kind: "skeleton", variant: "bone", weight: 40, minTime: 0 },
      { kind: "golem", variant: "crystal", weight: 28, minTime: 15 },
      { kind: "skeleton", variant: "azure", weight: 30, minTime: 45 },
      { kind: "golem", variant: "amethyst", weight: 24, minTime: 75 },
    ],
    bosses: [
      { time: 90, kind: "crystal_dragon", variant: "amethyst", name: "💎 アメジストドラゴン", hp: 1750, atk: 25, speed: 82, goldReward: 240 },
      { time: 180, kind: "crystal_dragon", variant: "emerald", name: "💎 エメラルドドラゴン", hp: 2350, atk: 28, speed: 86, goldReward: 320 },
      { time: 270, kind: "crystal_dragon", variant: "prism", name: "💎 クリスタルドラゴン", hp: 3100, atk: 31, speed: 90, goldReward: 440 },
    ],
    boss: {
      kind: "crystal_dragon",
      variant: "prism",
      name: "💎 クリスタルドラゴン",
      hp: 3100,
      atk: 31,
      speed: 90,
      goldReward: 440,
    },
    rarityWeights: {
      common: 12,
      uncommon: 28,
      rare: 34,
      epic: 19,
      legendary: 7,
    },
    dropSeries: ["knight", "cyber", "military", "police"],
    dropWeapons: ["dagger", "sword", "greatsword", "spear"],
  },
  {
    id: "astral_sanctuary",
    name: "Stage 4: 星屑の聖域",
    shortName: "星屑の聖域",
    theme: "astral",
    weakElements: ["thunder", "wind"],
    desc: "星屑が舞う幻想の聖域。ボス全3戦！歴代の精鋭と星屑の竜が待ち受ける！",
    bossTime: 285,
    eliteTimes: [45, 140, 235],
    requiredAchievements: 10,
    stagePower: 2.35,
    tileColors: {
      base: "#17132b",
      alt: "#1c1636",
      accent1: "#2f2459",
      detail1: "#fde047",
      detail2: "#a78bfa",
    },
    spawnIntervalBase: 0.88,
    spawnIntervalMin: 0.29,
    maxEnemies: 80,
    enemies: [
      { kind: "slime", variant: "pink", weight: 20, minTime: 0 },
      { kind: "bat", variant: "crimson", weight: 22, minTime: 0 },
      { kind: "goblin", variant: "dark", weight: 24, minTime: 10 },
      { kind: "wolf", variant: "crimson", weight: 24, minTime: 25 },
      { kind: "skeleton", variant: "azure", weight: 26, minTime: 40 },
      { kind: "golem", variant: "amethyst", weight: 22, minTime: 60 },
    ],
    bosses: [
      { time: 95, kind: "crystal_dragon", variant: "azure", name: "🌌 蒼星のクリスタルドラゴン", hp: 2300, atk: 29, speed: 86, goldReward: 300 },
      { time: 190, kind: "crystal_dragon", variant: "crimson", name: "🌌 紅星のクリスタルドラゴン", hp: 3050, atk: 32, speed: 90, goldReward: 400 },
      { time: 285, kind: "crystal_dragon", variant: "prism", name: "🌌 星屑のクリスタルドラゴン", hp: 3950, atk: 35, speed: 94, goldReward: 540 },
    ],
    boss: {
      kind: "crystal_dragon",
      variant: "prism",
      name: "🌌 星屑のクリスタルドラゴン",
      hp: 3950,
      atk: 35,
      speed: 94,
      goldReward: 540,
    },
    rarityWeights: {
      common: 5,
      uncommon: 20,
      rare: 36,
      epic: 27,
      legendary: 12,
    },
    dropSeries: ["witch", "angel", "magical", "idol"],
    dropWeapons: ["staff", "angel_rapier", "heart_scepter", "heart_dagger"],
  },
  {
    id: "coral_beach",
    name: "Stage 5: 常夏のサンゴビーチ",
    shortName: "サンゴビーチ",
    theme: "beach",
    weakElements: ["thunder"],
    desc: "きらめく砂浜にサンゴガニと発光クラゲ！ボス全3戦！最後はクラーケン・ロード！",
    bossTime: 285,
    eliteTimes: [45, 140, 235],
    requiredAchievements: 14,
    stagePower: 2.75,
    tileColors: {
      base: "#e6c98a",
      alt: "#dfc07e",
      accent1: "#38bdf8",
      detail1: "#fb7185",
      detail2: "#fef08a",
    },
    spawnIntervalBase: 0.85,
    spawnIntervalMin: 0.28,
    maxEnemies: 82,
    enemies: [
      { kind: "coral_crab", variant: "coral", weight: 42, minTime: 0 },
      { kind: "jellyfish", variant: "aqua", weight: 32, minTime: 15 },
      { kind: "coral_crab", variant: "azure", weight: 28, minTime: 45 },
      { kind: "jellyfish", variant: "pink", weight: 26, minTime: 75 },
    ],
    bosses: [
      { time: 95, kind: "kraken_queen", variant: "coral", name: "🐙 サンゴ・クラーケン", hp: 2900, atk: 32, speed: 78, goldReward: 380 },
      { time: 190, kind: "kraken_queen", variant: "abyss", name: "🐙 深海のクラーケン", hp: 3850, atk: 36, speed: 82, goldReward: 520 },
      { time: 285, kind: "kraken_queen", variant: "royal", name: "🐙 クラーケン・ロード", hp: 4950, atk: 40, speed: 86, goldReward: 700 },
    ],
    boss: {
      kind: "kraken_queen",
      variant: "royal",
      name: "🐙 クラーケン・ロード",
      hp: 4950,
      atk: 40,
      speed: 86,
      goldReward: 700,
    },
    rarityWeights: {
      common: 2,
      uncommon: 15,
      rare: 35,
      epic: 32,
      legendary: 16,
    },
    dropSeries: ["swim", "white_bikini", "pirate", "sailor"],
    dropWeapons: ["dagger", "spear", "parasol_lance", "candy_hammer"],
  },
  {
    id: "lava_temple",
    name: "Stage 6: 紅蓮の溶岩神殿",
    shortName: "溶岩神殿",
    theme: "volcano",
    weakElements: ["water"],
    desc: "灼熱の火球インプと溶岩騎士の神殿。ボス全4戦！頂点に不死鳥イグニス！",
    bossTime: 360,
    eliteTimes: [40, 130, 220, 310],
    requiredAchievements: 18,
    stagePower: 3.25,
    tileColors: {
      base: "#2b1c24",
      alt: "#24161e",
      accent1: "#45232e",
      detail1: "#f97316",
      detail2: "#fde047",
    },
    spawnIntervalBase: 0.8,
    spawnIntervalMin: 0.26,
    maxEnemies: 88,
    enemies: [
      { kind: "imp", variant: "flame", weight: 40, minTime: 0 },
      { kind: "lava_knight", variant: "magma", weight: 34, minTime: 15 },
      { kind: "imp", variant: "violet", weight: 28, minTime: 45 },
      { kind: "lava_knight", variant: "obsidian", weight: 24, minTime: 80 },
    ],
    bosses: [
      { time: 90, kind: "inferno_phoenix", variant: "azure", name: "🔥 蒼炎の不死鳥", hp: 3500, atk: 36, speed: 88, goldReward: 480 },
      { time: 180, kind: "inferno_phoenix", variant: "gold", name: "🔥 黄金の不死鳥", hp: 4550, atk: 40, speed: 92, goldReward: 620 },
      { time: 270, kind: "inferno_phoenix", variant: "violet", name: "🔥 紫炎の不死鳥", hp: 5650, atk: 44, speed: 95, goldReward: 780 },
      { time: 360, kind: "inferno_phoenix", variant: "crimson", name: "🔥 紅蓮の不死鳥イグニス", hp: 6800, atk: 48, speed: 98, goldReward: 960 },
    ],
    boss: {
      kind: "inferno_phoenix",
      variant: "crimson",
      name: "🔥 紅蓮の不死鳥イグニス",
      hp: 6800,
      atk: 48,
      speed: 98,
      goldReward: 960,
    },
    rarityWeights: {
      common: 0,
      uncommon: 10,
      rare: 32,
      epic: 38,
      legendary: 20,
    },
    dropSeries: ["devil", "goth", "bath", "nurse"],
    dropWeapons: ["greatsword", "devil_scythe", "sakura_katana", "dragon_guandao"],
  },
  {
    id: "dream_closet",
    name: "Stage 7: 夢幻のクロゼット回廊",
    shortName: "夢幻回廊",
    theme: "closet",
    weakElements: ["fire", "water"],
    desc: "薔薇と鏡が煌めく最終回廊。ボス全4戦！最奥に鏡姫ミラージュ！",
    bossTime: 380,
    eliteTimes: [45, 140, 235, 330],
    requiredAchievements: 22,
    stagePower: 3.8,
    tileColors: {
      base: "#2a1530",
      alt: "#36193d",
      accent1: "#4d2357",
      detail1: "#fbbf24",
      detail2: "#f472b6",
    },
    spawnIntervalBase: 0.76,
    spawnIntervalMin: 0.24,
    maxEnemies: 94,
    enemies: [
      { kind: "phantom_doll", variant: "rose", weight: 38, minTime: 0 },
      { kind: "mirror_knight", variant: "gold", weight: 34, minTime: 15 },
      { kind: "phantom_doll", variant: "midnight", weight: 28, minTime: 50 },
      { kind: "mirror_knight", variant: "crimson", weight: 26, minTime: 85 },
    ],
    bosses: [
      { time: 95, kind: "grand_mirror_queen", variant: "sapphire", name: "👑 蒼鏡のミラージュ", hp: 4600, atk: 42, speed: 90, goldReward: 650 },
      { time: 190, kind: "grand_mirror_queen", variant: "emerald", name: "👑 翠鏡のミラージュ", hp: 5950, atk: 46, speed: 94, goldReward: 850 },
      { time: 285, kind: "grand_mirror_queen", variant: "eclipse", name: "👑 漆黒のミラージュ", hp: 7350, atk: 50, speed: 97, goldReward: 1080 },
      { time: 380, kind: "grand_mirror_queen", variant: "royal", name: "👑 夢幻の鏡姫ミラージュ", hp: 8900, atk: 54, speed: 100, goldReward: 1350 },
    ],
    boss: {
      kind: "grand_mirror_queen",
      variant: "royal",
      name: "👑 夢幻の鏡姫ミラージュ",
      hp: 8900,
      atk: 54,
      speed: 100,
      goldReward: 1350,
    },
    rarityWeights: {
      common: 0,
      uncommon: 6,
      rare: 28,
      epic: 41,
      legendary: 25,
    },
    dropSeries: ["princess", "maid", "cafe", "camisole"],
    dropWeapons: ["sword", "staff", "heart_dagger", "angel_rapier", "heart_scepter", "parasol_lance"],
  },
];

// 難易度を正規化（boolean 互換あり）
export function normalizeDifficulty(difficulty = "normal") {
  if (difficulty === true || difficulty === "hard") return "hard";
  if (difficulty === "endless") return "endless";
  return "normal";
}

const BASIC_WEAPON_SPRITES = new Set(["dagger", "sword", "greatsword", "spear", "staff"]);

// 重ね着解放に必要な「幻影の糸」の個数（初出ステージ＆固有武器かで1〜4個）
export function getLayeredThreadCost(entry, seriesId = null) {
  if (!entry) return 1;
  let firstStageIdx = 0;
  if (entry.slot === "weapon") {
    const found = STAGES.findIndex((st) => Array.isArray(st.dropWeapons) && st.dropWeapons.includes(entry.spriteId));
    firstStageIdx = found >= 0 ? found : 0;
  } else if (seriesId) {
    const found = STAGES.findIndex((st) => Array.isArray(st.dropSeries) && st.dropSeries.includes(seriesId));
    firstStageIdx = found >= 0 ? found : 0;
  }

  let cost = 1;
  if (firstStageIdx <= 1) cost = 1;
  else if (firstStageIdx <= 3) cost = 2;
  else if (firstStageIdx <= 5) cost = 3;
  else cost = 4;

  if (entry.slot === "weapon" && entry.spriteId && !BASIC_WEAPON_SPRITES.has(entry.spriteId)) {
    cost = Math.max(2, cost);
  }
  return Math.min(4, Math.max(1, cost));
}

// 難易度（normal / hard / endless）補正を適用した派生ステージ定義を返す
export function buildEffectiveStage(baseStage, difficulty = "normal") {
  if (!baseStage) return baseStage;
  const mode = normalizeDifficulty(difficulty);
  if (mode === "normal") return baseStage;

  const rw = baseStage.rarityWeights || {};
  if (mode === "endless") {
    const baseBossHp = Math.round(Math.max(1000, baseStage.boss?.hp || 1200) * 2.0);
    const baseBossAtk = Math.round(Math.max(14, baseStage.boss?.atk || 18) * 1.6);
    const baseBossGold = Math.max(120, baseStage.boss?.goldReward || 180);
    const uniqueBosses = [];
    const seenKinds = new Set();
    for (const s of STAGES) {
      if (s.boss && !seenKinds.has(s.boss.kind)) {
        seenKinds.add(s.boss.kind);
        uniqueBosses.push(s.boss);
      }
    }
    const ordered = [];
    if (baseStage.boss) {
      ordered.push({
        ...baseStage.boss,
        name: `∞ ${baseStage.boss.name}`,
        hp: Math.round(baseStage.boss.hp * 2.0),
        atk: Math.round(baseStage.boss.atk * 1.6),
        speed: Math.round(baseStage.boss.speed * 1.2),
      });
    }
    for (const b of uniqueBosses) {
      if (baseStage.boss && b.kind === baseStage.boss.kind) continue;
      ordered.push({
        ...b,
        name: `∞ ${b.name}`,
        hp: Math.round(baseBossHp * (0.9 + Math.min(0.45, ordered.length * 0.08))),
        atk: Math.round(baseBossAtk * (0.95 + Math.min(0.25, ordered.length * 0.04))),
        speed: Math.round(b.speed * 1.2),
        goldReward: Math.round(baseBossGold * (0.95 + Math.min(0.35, ordered.length * 0.06))),
      });
    }

    return {
      ...baseStage,
      difficulty: "endless",
      isEndless: true,
      isHard: false,
      name: `∞ [ENDLESS] ${baseStage.name}`,
      shortName: `∞ ${baseStage.shortName}`,
      bossTime: 90,
      eliteTimes: [30, 60],
      stagePower: Number((baseStage.stagePower + 0.55).toFixed(2)),
      hardHpMult: 2.0,
      hardAtkMult: 1.6,
      hardSpeedMult: 1.2,
      hardGoldMult: 1.2,
      spawnIntervalBase: Number((baseStage.spawnIntervalBase / 1.3).toFixed(2)),
      spawnIntervalMin: Number((baseStage.spawnIntervalMin / 1.3).toFixed(2)),
      maxEnemies: Math.round(baseStage.maxEnemies * 1.3),
      boss: ordered[0] || baseStage.boss,
      bossPool: ordered,
      rarityWeights: {
        common: Math.round((rw.common || 0) * 0.5),
        uncommon: Math.round(rw.uncommon || 0),
        rare: Math.round((rw.rare || 0) * 1.2),
        epic: Math.round((rw.epic || 0) * 1.5),
        legendary: Math.round((rw.legendary || 0) * 1.6),
      },
    };
  }

  const scaleBoss = (b) =>
    b
      ? {
          ...b,
          name: b.name.startsWith("🔥 ") ? b.name : `🔥 ${b.name}`,
          hp: Math.round(b.hp * 1.65),
          atk: Math.round(b.atk * 1.35),
          speed: Math.round(b.speed * 1.12),
        }
      : b;
  return {
    ...baseStage,
    difficulty: "hard",
    isHard: true,
    isEndless: false,
    name: `🔥 [HARD] ${baseStage.name}`,
    shortName: `🔥 ${baseStage.shortName}`,
    stagePower: Number((baseStage.stagePower + 0.35).toFixed(2)),
    hardHpMult: 1.65,
    hardAtkMult: 1.35,
    hardSpeedMult: 1.12,
    hardGoldMult: 1.35,
    spawnIntervalBase: Number((baseStage.spawnIntervalBase / 1.2).toFixed(2)),
    spawnIntervalMin: Number((baseStage.spawnIntervalMin / 1.2).toFixed(2)),
    maxEnemies: Math.round(baseStage.maxEnemies * 1.2),
    boss: scaleBoss(baseStage.boss),
    bosses: Array.isArray(baseStage.bosses) ? baseStage.bosses.map(scaleBoss) : undefined,
    bossPool: Array.isArray(baseStage.bossPool) ? baseStage.bossPool.map(scaleBoss) : undefined,
    rarityWeights: {
      common: Math.round((rw.common || 0) * 0.5),
      uncommon: Math.round(rw.uncommon || 0),
      rare: Math.round((rw.rare || 0) * 1.2),
      epic: Math.round((rw.epic || 0) * 1.8),
      legendary: Math.round((rw.legendary || 0) * 1.8),
    },
  };
}
