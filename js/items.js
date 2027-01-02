// 装備部位・5武器種・レアリティ・ランダムOP・装備強化ロジック

export const SLOTS = ["weapon", "head", "body", "arms", "waist", "feet"];

export const SLOT_LABELS = {
  weapon: "武器",
  head: "頭",
  body: "胴",
  arms: "腕",
  waist: "腰",
  feet: "足",
};

export const RARITIES = {
  common: {
    id: "common",
    label: "Common",
    jp: "コモン",
    mult: 1.0,
    opCount: 0,
    sellBase: 15,
    colorHex: "#e2e8f0",
  },
  uncommon: {
    id: "uncommon",
    label: "Uncommon",
    jp: "アンコモン",
    mult: 1.25,
    opCount: 0,
    sellBase: 30,
    colorHex: "#6ee7b7",
  },
  rare: {
    id: "rare",
    label: "Rare",
    jp: "レア",
    mult: 1.55,
    opCount: 1,
    sellBase: 60,
    colorHex: "#60a5fa",
  },
  epic: {
    id: "epic",
    label: "Epic",
    jp: "エピック",
    mult: 1.95,
    opCount: 2,
    sellBase: 120,
    colorHex: "#c084fc",
  },
  legendary: {
    id: "legendary",
    label: "Legendary",
    jp: "レジェンダリー",
    mult: 2.5,
    opCount: 3,
    sellBase: 250,
    colorHex: "#fbbf24",
  },
};

// 全25衣装シリーズ定義（デバッグ試着＆シリーズセット効果で共用）
export const EQUIPMENT_SERIES = [
  {
    id: "casual",
    name: "普段着（カジュアル）",
    parts: { head: "casual_beret", body: "casual_top", arms: "casual_watch", waist: "casual_denim_skirt", feet: "casual_shoes" },
    bonuses: [
      { count: 2, label: "移動速度 +12 / 回収範囲 +10px", stats: { moveSpeed: 12, pickupRange: 10 } },
      { count: 4, label: "経験値 +15% / 回避率 +6%", stats: { expBonus: 0.15, dodge: 0.06 } },
    ],
  },
  {
    id: "magical",
    name: "魔法少女",
    parts: { head: "magical_ribbon", body: "magical_top", arms: "magical_cuffs", waist: "magical_skirt", feet: "magical_boots" },
    bonuses: [
      { count: 2, label: "攻撃力 +8 / 攻撃リーチ +10%", stats: { atk: 8, reachPct: 0.1 } },
      { count: 4, label: "攻撃速度 +14% / クリ率 +8%", stats: { attackSpeed: 0.14, critRate: 0.08 } },
    ],
  },
  {
    id: "cafe",
    name: "スイーツカフェ",
    parts: { head: "cafe_bunny_ears", body: "cafe_blouse", arms: "cafe_wrist_frill", waist: "cafe_apron_skirt", feet: "cafe_shoes" },
    bonuses: [
      { count: 2, label: "最大HP +30 / 回収範囲 +12px", stats: { maxHp: 30, pickupRange: 12 } },
      { count: 4, label: "攻撃速度 +12% / 経験値 +18%", stats: { attackSpeed: 0.12, expBonus: 0.18 } },
    ],
  },
  {
    id: "angel",
    name: "エンジェル",
    parts: { head: "angel_halo", body: "angel_tunic", arms: "angel_bangle", waist: "angel_skirt", feet: "angel_sandals" },
    bonuses: [
      { count: 2, label: "最大HP +40 / 防御力 +4", stats: { maxHp: 40, def: 4 } },
      { count: 4, label: "攻撃リーチ +14% / 回避率 +8%", stats: { reachPct: 0.14, dodge: 0.08 } },
    ],
  },
  {
    id: "nurse",
    name: "キューティーナース",
    parts: { head: "nurse_cap", body: "nurse_top", arms: "nurse_band", waist: "nurse_skirt", feet: "nurse_shoes" },
    bonuses: [
      { count: 2, label: "最大HP +45 / 防御力 +3", stats: { maxHp: 45, def: 3 } },
      { count: 4, label: "最大HP +65 / 移動速度 +14", stats: { maxHp: 65, moveSpeed: 14 } },
    ],
  },
  {
    id: "cyber",
    name: "サイバーパンク",
    parts: { head: "cyber_visor", body: "cyber_jacket", arms: "cyber_band", waist: "cyber_skirt", feet: "cyber_boots" },
    bonuses: [
      { count: 2, label: "クリ率 +7% / 攻撃速度 +10%", stats: { critRate: 0.07, attackSpeed: 0.1 } },
      { count: 4, label: "攻撃力 +14 / 移動速度 +18", stats: { atk: 14, moveSpeed: 18 } },
    ],
  },
  {
    id: "kunoichi",
    name: "くノ一",
    parts: { head: "kunoichi_headband", body: "kunoichi_top", arms: "kunoichi_guards", waist: "kunoichi_skirt", feet: "kunoichi_boots" },
    bonuses: [
      { count: 2, label: "移動速度 +16 / 回避率 +6%", stats: { moveSpeed: 16, dodge: 0.06 } },
      { count: 4, label: "クリ率 +10% / 攻撃速度 +15%", stats: { critRate: 0.1, attackSpeed: 0.15 } },
    ],
  },
  {
    id: "devil",
    name: "ダークデビル",
    parts: { head: "devil_horns", body: "devil_corset", arms: "devil_bracelets", waist: "devil_skirt", feet: "devil_boots" },
    bonuses: [
      { count: 2, label: "攻撃力 +10 / クリ率 +6%", stats: { atk: 10, critRate: 0.06 } },
      { count: 4, label: "攻撃力 +18 / 攻撃リーチ +12%", stats: { atk: 18, reachPct: 0.12 } },
    ],
  },
  {
    id: "military",
    name: "ミリタリー",
    parts: { head: "military_cap", body: "military_jacket", arms: "military_gloves", waist: "military_skirt", feet: "military_boots" },
    bonuses: [
      { count: 2, label: "防御力 +5 / 攻撃力 +8", stats: { def: 5, atk: 8 } },
      { count: 4, label: "最大HP +50 / 攻撃速度 +12%", stats: { maxHp: 50, attackSpeed: 0.12 } },
    ],
  },
  {
    id: "pirate",
    name: "パイレーツ",
    parts: { head: "pirate_hat", body: "pirate_top", arms: "pirate_cuffs", waist: "pirate_skirt", feet: "pirate_boots" },
    bonuses: [
      { count: 2, label: "攻撃力 +9 / 回収範囲 +10px", stats: { atk: 9, pickupRange: 10 } },
      { count: 4, label: "クリ率 +11% / 経験値 +16%", stats: { critRate: 0.11, expBonus: 0.16 } },
    ],
  },
  {
    id: "adventurer",
    name: "冒険者",
    parts: { head: "ribbon", body: "tunic", arms: "gloves", waist: "skirt_pleated", feet: "boots" },
    bonuses: [
      { count: 2, label: "最大HP +25 / 攻撃力 +6", stats: { maxHp: 25, atk: 6 } },
      { count: 4, label: "防御力 +5 / 経験値 +15%", stats: { def: 5, expBonus: 0.15 } },
    ],
  },
  {
    id: "maid",
    name: "クラシックメイド",
    parts: { head: "cat_ears", body: "maid", arms: "frill_cuffs", waist: "skirt_frill", feet: "kneesocks" },
    extraParts: { head: ["maid_band"] },
    bonuses: [
      { count: 2, label: "攻撃速度 +10% / 回収範囲 +10px", stats: { attackSpeed: 0.1, pickupRange: 10 } },
      { count: 4, label: "攻撃力 +12 / 回避率 +8%", stats: { atk: 12, dodge: 0.08 } },
    ],
  },
  {
    id: "knight",
    name: "乙女の騎士",
    parts: { head: "knight_helm", body: "armor", arms: "gauntlets", waist: "skirt_knight", feet: "greaves" },
    bonuses: [
      { count: 2, label: "防御力 +6 / 最大HP +35", stats: { def: 6, maxHp: 35 } },
      { count: 4, label: "攻撃力 +14 / 攻撃リーチ +14%", stats: { atk: 14, reachPct: 0.14 } },
    ],
  },
  {
    id: "princess",
    name: "プリンセス",
    parts: { head: "tiara", body: "dress", arms: null, waist: "ribbon_sash", feet: "heels" },
    bonuses: [
      { count: 2, label: "最大HP +35 / 回収範囲 +12px", stats: { maxHp: 35, pickupRange: 12 } },
      { count: 4, label: "攻撃力 +16 / 経験値 +20%", stats: { atk: 16, expBonus: 0.2 } },
    ],
  },
  {
    id: "ranger",
    name: "レンジャー",
    parts: { head: "flower_crown", body: "jacket", arms: null, waist: "belt_pouch", feet: "sneakers" },
    bonuses: [
      { count: 2, label: "移動速度 +14 / クリ率 +6%", stats: { moveSpeed: 14, critRate: 0.06 } },
      { count: 4, label: "攻撃速度 +14% / 回収範囲 +16px", stats: { attackSpeed: 0.14, pickupRange: 16 } },
    ],
  },
  {
    id: "sailor",
    name: "セーラー服",
    parts: { head: "sailor_hairpin", body: "sailor_top", arms: "bracelet", waist: "sailor_skirt", feet: "loose_socks" },
    bonuses: [
      { count: 2, label: "移動速度 +12 / 攻撃速度 +8%", stats: { moveSpeed: 12, attackSpeed: 0.08 } },
      { count: 4, label: "経験値 +20% / クリ率 +8%", stats: { expBonus: 0.2, critRate: 0.08 } },
    ],
  },
  {
    id: "swim",
    name: "サマー水着",
    parts: { head: "swim_hairpin", body: "swim_top", arms: "wrist_misanga", waist: "swim_bottom", feet: "ankle_misanga" },
    bonuses: [
      { count: 2, label: "移動速度 +18 / 回避率 +6%", stats: { moveSpeed: 18, dodge: 0.06 } },
      { count: 4, label: "攻撃速度 +16% / クリ率 +8%", stats: { attackSpeed: 0.16, critRate: 0.08 } },
    ],
  },
  {
    id: "white_bikini",
    name: "白ビキニ",
    parts: { head: "white_bikini_hairpin", body: "white_bikini_top", arms: "white_shell_bracelet", waist: "white_bikini_bottom", feet: "white_sandals" },
    bonuses: [
      { count: 2, label: "クリ率 +8% / 回避率 +6%", stats: { critRate: 0.08, dodge: 0.06 } },
      { count: 4, label: "攻撃力 +15 / 移動速度 +20", stats: { atk: 15, moveSpeed: 20 } },
    ],
  },
  {
    id: "bath",
    name: "風呂上り（バスタオル）",
    parts: { head: "bath_head_towel", body: "bath_towel_top", arms: "bath_wristband", waist: "bath_towel_bottom", feet: "bath_slippers" },
    bonuses: [
      { count: 2, label: "最大HP +40 / 回収範囲 +12px", stats: { maxHp: 40, pickupRange: 12 } },
      { count: 4, label: "回避率 +10% / 攻撃速度 +14%", stats: { dodge: 0.1, attackSpeed: 0.14 } },
    ],
  },
  {
    id: "camisole",
    name: "キャミソール",
    parts: { head: "cami_headband", body: "camisole_top", arms: "cami_scrunchie", waist: "cami_shorts", feet: "cami_socks" },
    bonuses: [
      { count: 2, label: "移動速度 +14 / 回避率 +7%", stats: { moveSpeed: 14, dodge: 0.07 } },
      { count: 4, label: "攻撃速度 +15% / 回収範囲 +14px", stats: { attackSpeed: 0.15, pickupRange: 14 } },
    ],
  },
  {
    id: "goth",
    name: "ゴスロリ",
    parts: { head: "goth_headdress", body: "goth_top", arms: "goth_cuffs", waist: "goth_skirt", feet: "goth_shoes" },
    bonuses: [
      { count: 2, label: "クリ率 +8% / 攻撃力 +9", stats: { critRate: 0.08, atk: 9 } },
      { count: 4, label: "攻撃リーチ +16% / 攻撃力 +15", stats: { reachPct: 0.16, atk: 15 } },
    ],
  },
  {
    id: "witch",
    name: "魔女・星詠み",
    parts: { head: "witch_hat", body: "robe", arms: null, waist: null, feet: null },
    bonuses: [
      { count: 2, label: "攻撃力 +12 / 攻撃リーチ +16% / 経験値 +12%", stats: { atk: 12, reachPct: 0.16, expBonus: 0.12 } },
    ],
  },
  {
    id: "miko",
    name: "巫女（和モダン）",
    parts: { head: "miko_ribbon", body: "miko_top", arms: "miko_cuffs", waist: "miko_hakama", feet: "miko_boots" },
    bonuses: [
      { count: 2, label: "攻撃力 +9 / 攻撃リーチ +12%", stats: { atk: 9, reachPct: 0.12 } },
      { count: 4, label: "クリ率 +9% / 経験値 +18%", stats: { critRate: 0.09, expBonus: 0.18 } },
    ],
  },
  {
    id: "china",
    name: "チャイナ（カンフー）",
    parts: { head: "china_buns", body: "china_top", arms: "china_cuffs", waist: "china_skirt", feet: "china_shoes" },
    bonuses: [
      { count: 2, label: "移動速度 +16 / 攻撃速度 +10%", stats: { moveSpeed: 16, attackSpeed: 0.1 } },
      { count: 4, label: "攻撃力 +14 / 回避率 +8%", stats: { atk: 14, dodge: 0.08 } },
    ],
  },
  {
    id: "cheer",
    name: "チアリーダー",
    parts: { head: "cheer_ribbon", body: "cheer_top", arms: "cheer_bands", waist: "cheer_skirt", feet: "cheer_sneakers" },
    bonuses: [
      { count: 2, label: "最大HP +35 / 攻撃速度 +12%", stats: { maxHp: 35, attackSpeed: 0.12 } },
      { count: 4, label: "移動速度 +18 / クリ率 +10%", stats: { moveSpeed: 18, critRate: 0.1 } },
    ],
  },
  {
    id: "idol",
    name: "ステージアイドル",
    parts: { head: "idol_crown", body: "idol_top", arms: "idol_bands", waist: "idol_skirt", feet: "idol_boots" },
    bonuses: [
      { count: 2, label: "攻撃速度 +10% / 移動速度 +14", stats: { attackSpeed: 0.1, moveSpeed: 14 } },
      { count: 4, label: "攻撃速度 +15% / 経験値 +20%", stats: { attackSpeed: 0.15, expBonus: 0.2 } },
    ],
  },
  {
    id: "jiangshi",
    name: "キョンシー道士",
    parts: { head: "jiangshi_hat", body: "jiangshi_coat", arms: "jiangshi_sleeves", waist: "jiangshi_skirt", feet: "jiangshi_shoes" },
    bonuses: [
      { count: 2, label: "回避率 +7% / 移動速度 +14", stats: { dodge: 0.07, moveSpeed: 14 } },
      { count: 4, label: "回避率 +10% / クリ率 +10%", stats: { dodge: 0.1, critRate: 0.1 } },
    ],
  },
  {
    id: "police",
    name: "ミニスカポリス",
    parts: { head: "police_cap", body: "police_shirt", arms: "police_gloves", waist: "police_skirt", feet: "police_boots" },
    bonuses: [
      { count: 2, label: "攻撃力 +9 / 防御力 +5", stats: { atk: 9, def: 5 } },
      { count: 4, label: "攻撃力 +15 / 移動速度 +18", stats: { atk: 15, moveSpeed: 18 } },
    ],
  },
];

export function getItemSeries(item) {
  if (!item || item.slot === "weapon" || !item.spriteId) return null;
  for (const s of EQUIPMENT_SERIES) {
    if (s.parts[item.slot] === item.spriteId) return s;
    if (s.extraParts?.[item.slot]?.includes(item.spriteId)) return s;
  }
  return null;
}

// 全28シリーズのフルセット固有パッシブ定義（各シリーズの全部位装備で発動）
export const SERIES_FULL_SET_BONUSES = {
  casual: { icon: "🧲", name: "気ままな回収", kind: "magnet_pulse", interval: 5.5, radius: 280, color: "#72efdd", desc: "5.5秒ごとに周囲280pxのジェム・属性オーブを自動吸引" },
  magical: { icon: "🌟", name: "マジカルスター波", kind: "aura_pulse", interval: 3.2, radius: 135, atkMult: 1.1, color: "#f472b6", desc: "3.2秒ごとに周囲135pxへ魔法波（ATK×1.1）" },
  cafe: { icon: "🍰", name: "スイーツタイム", kind: "regen", interval: 5.0, healPct: 0.05, desc: "5.0秒ごとに最大HPの5%自動回復" },
  angel: { icon: "👼", name: "聖なる癒し", kind: "regen", interval: 4.5, healPct: 0.06, knockback: 150, radius: 120, color: "#fef08a", desc: "4.5秒ごとに最大HPの6%回復＋周囲の敵を押し返す" },
  nurse: { icon: "💉", name: "ナイチンゲール回復", kind: "regen", interval: 4.0, healPct: 0.07, desc: "4.0秒ごとに最大HPの7%自動回復" },
  cyber: { icon: "⚡", name: "サイバーオーバードライブ", kind: "dash_shock", radius: 125, atkMult: 1.35, color: "#22d3ee", stats: { dashCdReduce: 0.3 }, desc: "回避CD -30%＋回避時に電撃衝撃波（ATK×1.35）" },
  kunoichi: { icon: "🥷", name: "影分身・手裏剣", kind: "dash_shock", radius: 120, atkMult: 1.25, color: "#f43f5e", stats: { dashCdReduce: 0.3 }, desc: "回避CD -30%＋回避時に手裏剣衝撃波（ATK×1.25）" },
  devil: { icon: "🦇", name: "ダークフレイム", kind: "homing_shot", interval: 2.0, atkMult: 1.25, color: "#f43f5e", desc: "2.0秒ごとに追尾ダーク弾（ATK×1.25）" },
  military: { icon: "💥", name: "タクティカルショック", kind: "aura_pulse", interval: 3.4, radius: 140, atkMult: 1.25, color: "#fb923c", desc: "3.4秒ごとに周囲140pxへ爆風波（ATK×1.25）" },
  pirate: { icon: "🏴‍☠️", name: "略奪の魂", kind: "kill_heal", chance: 0.22, healPct: 0.03, stats: { goldBonus: 0.15 }, desc: "撃破時22%でHP3%回復＋獲得ゴールド +15%" },
  adventurer: { icon: "🧭", name: "冒険者の勘", kind: "magnet_pulse", interval: 5.5, radius: 280, color: "#72efdd", desc: "5.5秒ごとに周囲280pxのジェム・属性オーブを自動吸引" },
  maid: { icon: "🫖", name: "極上の給仕", kind: "stat_only", stats: { goldBonus: 0.25, expBonus: 0.2 }, desc: "獲得ゴールド +25% / 経験値 +20%" },
  knight: { icon: "🛡️", name: "聖騎士の結界", kind: "barrier_wave", interval: 4.5, radius: 135, atkMult: 1.0, color: "#93c5fd", desc: "4.5秒ごとに周囲135pxの敵弾消去＋衝撃波（ATK×1.0）" },
  princess: { icon: "👑", name: "王女の祝福", kind: "stat_only", stats: { goldBonus: 0.3, expBonus: 0.2 }, desc: "獲得ゴールド +30% / 経験値 +20%" },
  ranger: { icon: "🌿", name: "森の呼び声", kind: "magnet_pulse", interval: 5.0, radius: 300, color: "#4ade80", desc: "5.0秒ごとに周囲300pxのジェム・属性オーブを自動吸引" },
  sailor: { icon: "🎀", name: "青春ブースト", kind: "stat_only", stats: { goldBonus: 0.2, expBonus: 0.25 }, desc: "獲得ゴールド +20% / 経験値 +25%" },
  swim: { icon: "🌊", name: "サマースプラッシュ", kind: "aura_pulse", interval: 3.0, radius: 130, atkMult: 1.0, slow: true, color: "#38bdf8", desc: "3.0秒ごとに周囲130pxへ水波紋（ATK×1.0＋スロー）" },
  white_bikini: { icon: "🐚", name: "真夏の輝き", kind: "kill_heal", chance: 0.25, healPct: 0.03, stats: { moveSpeed: 10 }, desc: "撃破時25%でHP3%回復＋移動速度 +10" },
  bath: { icon: "♨️", name: "湯上りリラックス", kind: "regen", interval: 4.5, healPct: 0.06, desc: "4.5秒ごとに最大HPの6%自動回復" },
  camisole: { icon: "🫧", name: "ふわふわ吸引", kind: "magnet_pulse", interval: 5.5, radius: 280, color: "#c4b5fd", desc: "5.5秒ごとに周囲280pxのジェム・属性オーブを自動吸引" },
  goth: { icon: "🦇", name: "使い魔コウモリ", kind: "homing_shot", interval: 1.9, atkMult: 1.15, color: "#c084fc", desc: "1.9秒ごとに追尾コウモリ弾（ATK×1.15）" },
  witch: { icon: "🔮", name: "星詠みの追尾弾", kind: "homing_shot", interval: 2.4, atkMult: 1.0, color: "#a78bfa", desc: "2.4秒ごとに追尾スター弾（ATK×1.0）" },
  miko: { icon: "⛩️", name: "破魔の結界", kind: "barrier_wave", interval: 4.2, radius: 145, atkMult: 1.15, color: "#fde047", desc: "4.2秒ごとに周囲145pxの敵弾消去＋破魔波（ATK×1.15）" },
  china: { icon: "🐉", name: "龍拳ステップ", kind: "dash_shock", radius: 125, atkMult: 1.3, color: "#fbbf24", stats: { dashCdReduce: 0.28 }, desc: "回避CD -28%＋回避時に気功衝撃波（ATK×1.3）" },
  cheer: { icon: "📣", name: "チア応援ウェーブ", kind: "aura_pulse", interval: 3.0, radius: 135, atkMult: 1.1, healPct: 0.02, color: "#fb7185", desc: "3.0秒ごとに周囲135pxへ応援波（ATK×1.1＋HP2%回復）" },
  idol: { icon: "🎤", name: "アンコール・フィーバー", kind: "stat_only", stats: { goldBonus: 0.22, expBonus: 0.25 }, desc: "獲得ゴールド +22% / 経験値 +25%" },
  jiangshi: { icon: "🧿", name: "精気吸収", kind: "kill_heal", chance: 0.26, healPct: 0.035, desc: "撃破時26%で最大HP3.5%回復" },
  police: { icon: "🚨", name: "スタンサイレン", kind: "aura_pulse", interval: 3.2, radius: 130, atkMult: 1.0, stun: 0.65, color: "#60a5fa", desc: "3.2秒ごとに周囲130pxへサイレン波（ATK×1.0＋短スタン）" },
};

export function getSeriesFullSetBonus(seriesOrId) {
  const id = typeof seriesOrId === "string" ? seriesOrId : seriesOrId?.id;
  return id ? SERIES_FULL_SET_BONUSES[id] || null : null;
}

export function getActiveSeriesBonuses(equippedItems) {
  const counts = new Map();
  for (const slot of ["head", "body", "arms", "waist", "feet"]) {
    const it = equippedItems?.[slot];
    const series = getItemSeries(it);
    if (!series) continue;
    counts.set(series.id, (counts.get(series.id) || 0) + 1);
  }
  const active = [];
  for (const [seriesId, count] of counts.entries()) {
    const series = EQUIPMENT_SERIES.find((s) => s.id === seriesId);
    if (!series) continue;
    const totalParts = Object.values(series.parts).filter(Boolean).length;
    const unlockedBonuses = (series.bonuses || []).filter((b) => count >= b.count);
    const fullSetBonus = count >= totalParts ? getSeriesFullSetBonus(series) : null;
    if (unlockedBonuses.length > 0 || fullSetBonus) {
      active.push({ series, count, totalParts, unlockedBonuses, fullSetBonus });
    }
  }
  return active;
}

// SPEC 4.2 準拠の5武器種定義
export const WEAPON_TYPES = {
  dagger: {
    id: "dagger",
    name: "短剣",
    reach: 55,
    attackInterval: 0.35,
    arcAngle: 80,
    attackType: "dagger",
    knockback: 55,
    baseAtk: 10,
    critRate: 0.16,
    desc: "超高速の連続斬り。高クリティカルで懐に飛び込むスタイル。",
  },
  sword: {
    id: "sword",
    name: "片手剣",
    reach: 85,
    attackInterval: 0.70,
    arcAngle: 120,
    attackType: "sword",
    knockback: 110,
    baseAtk: 18,
    critRate: 0.06,
    desc: "バランスの良い120度扇状斬撃。扱いやすい入門武器。",
  },
  greatsword: {
    id: "greatsword",
    name: "大剣",
    reach: 125,
    attackInterval: 1.35,
    arcAngle: 220,
    attackType: "greatsword",
    knockback: 230,
    baseAtk: 34,
    critRate: 0.05,
    desc: "広範囲の重い薙ぎ払い＋強ノックバックで敵を吹き飛ばす。",
  },
  spear: {
    id: "spear",
    name: "槍",
    reach: 145,
    attackInterval: 0.80,
    arcAngle: 30,
    attackType: "spear",
    knockback: 120,
    baseAtk: 22,
    critRate: 0.09,
    desc: "狭い幅だが前方一直線に遠くまで貫通する突き攻撃。",
  },
  staff: {
    id: "staff",
    name: "魔法杖",
    reach: 220,
    attackInterval: 1.00,
    arcAngle: 0,
    attackType: "staff",
    knockback: 90,
    splashRadius: 52,
    baseAtk: 24,
    critRate: 0.06,
    desc: "最寄りの敵へ魔法弾を発射し、着弾点で小範囲爆発。",
  },
};

// 新武器10種の固有効果定義（spriteId ベース）
export const WEAPON_UNIQUE_EFFECTS = {
  heart_dagger: {
    id: "lovely_chain",
    icon: "💖",
    name: "ラブリーチェイン",
    desc: "クリティカル発生時にHPを小回復し、周囲へハート衝撃波（ATK×65%）を放つ。",
  },
  kunai: {
    id: "pierce_kunai",
    icon: "🌀",
    name: "貫通三連クナイ",
    desc: "近接斬撃の代わりに高速貫通クナイを3連扇状投擲（最大4体貫通・長射程）。",
  },
  angel_rapier: {
    id: "saint_rush",
    icon: "🪶",
    name: "セイントラッシュ",
    desc: "前方へ聖光の3連突き（1回で3ヒット×45%・リーチ+25%）を繰り出す。",
  },
  sakura_katana: {
    id: "sakura_slash",
    icon: "🌸",
    name: "桜花一閃",
    desc: "攻撃時に貫通する桜吹雪の斬撃波を前方へ飛ばし、クリティカル倍率が2.2倍になる。",
  },
  candy_hammer: {
    id: "sweet_stun",
    icon: "🍬",
    name: "スイートスタン",
    desc: "ヒットした敵を40%の確率で1.1秒間気絶（スタン）させ、動きを止める。",
  },
  devil_scythe: {
    id: "soul_drain",
    icon: "🩸",
    name: "ソウルドレイン",
    desc: "与ダメージの6%分HPを吸収（上限5%）し、HPが満タンでない時は与ダメージ+30%＆攻撃リーチ+15%。",
  },
  parasol_lance: {
    id: "elegant_guard",
    icon: "☂️",
    name: "エレガントガード",
    desc: "攻撃時に前方の敵弾を弾き消す優雅な風を纏い、ノックバックが1.6倍になる。",
  },
  dragon_guandao: {
    id: "dragon_spin",
    icon: "🐉",
    name: "青龍回転斬",
    desc: "直線突きの代わりに周囲360°を薙ぎ払う大回転斬りで囲まれた敵を一掃する。",
  },
  heart_scepter: {
    id: "twin_heart_bomb",
    icon: "💗",
    name: "ツインハートボム",
    desc: "最寄りの敵2体へ同時にハート魔法弾を発射し、爆発範囲が+25%広がる。",
  },
  onusa_wand: {
    id: "purify_wave",
    icon: "⛩️",
    name: "破邪の浄化",
    desc: "発射＆着弾時に周囲の敵弾を浄化消去し、消した弾の数に応じて周囲へ浄化ダメージ。",
  },
};

export function getWeaponUniqueEffect(item) {
  if (!item || item.slot !== "weapon" || !item.spriteId) return null;
  return WEAPON_UNIQUE_EFFECTS[item.spriteId] || null;
}

// 全15武器の持ち手アンカー(0..1)＆表示スケール＆基準角度オフセット（バトル＆プレビュー共用）
export const WEAPON_HOLD_PROFILES = {
  dagger:         { anchorX: 0.25, anchorY: 0.75, scale: 0.86, angleOffset: 0 },
  sword:          { anchorX: 0.24, anchorY: 0.75, scale: 1.04, angleOffset: 0 },
  greatsword:     { anchorX: 0.24, anchorY: 0.76, scale: 1.28, angleOffset: 0 },
  spear:          { anchorX: 0.30, anchorY: 0.70, scale: 1.26, angleOffset: 0 },
  staff:          { anchorX: 0.27, anchorY: 0.73, scale: 1.12, angleOffset: 0 },
  heart_dagger:   { anchorX: 0.24, anchorY: 0.76, scale: 0.88, angleOffset: 0 },
  kunai:          { anchorX: 0.26, anchorY: 0.74, scale: 0.84, angleOffset: 0 },
  angel_rapier:   { anchorX: 0.26, anchorY: 0.76, scale: 1.12, angleOffset: 0 },
  sakura_katana:  { anchorX: 0.26, anchorY: 0.74, scale: 1.16, angleOffset: 0 },
  candy_hammer:   { anchorX: 0.26, anchorY: 0.74, scale: 1.30, angleOffset: -0.05 },
  devil_scythe:   { anchorX: 0.31, anchorY: 0.70, scale: 1.38, angleOffset: -0.04 },
  parasol_lance:  { anchorX: 0.25, anchorY: 0.76, scale: 1.26, angleOffset: 0 },
  dragon_guandao: { anchorX: 0.32, anchorY: 0.69, scale: 1.34, angleOffset: 0 },
  heart_scepter:  { anchorX: 0.25, anchorY: 0.75, scale: 1.14, angleOffset: 0 },
  onusa_wand:     { anchorX: 0.27, anchorY: 0.73, scale: 1.16, angleOffset: 0.04 },
};

export function getWeaponHoldProfile(weaponOrSpriteId) {
  const spriteId = typeof weaponOrSpriteId === "string" ? weaponOrSpriteId : weaponOrSpriteId?.spriteId;
  if (spriteId && WEAPON_HOLD_PROFILES[spriteId]) return WEAPON_HOLD_PROFILES[spriteId];
  const wt = typeof weaponOrSpriteId === "object" ? weaponOrSpriteId?.weaponType : null;
  if (wt && WEAPON_HOLD_PROFILES[wt]) return WEAPON_HOLD_PROFILES[wt];
  return WEAPON_HOLD_PROFILES.sword;
}

// 装備テンプレート（spriteId + カラーパレット差し替えで多彩な見た目）
const ITEM_TEMPLATES = {
  weapon: [
    {
      name: "ショートダガー",
      weaponType: "dagger",
      spriteId: "dagger",
      palettes: [
        { k: "#2d2638", "1": "#dbeafe", "2": "#93c5fd", w: "#ffffff", g: "#fbbf24", b: "#9a3412" },
        { k: "#3b1830", "1": "#fbcfe8", "2": "#f472b6", w: "#ffffff", g: "#fde047", b: "#701a75" },
      ],
    },
    {
      name: "メイデンソード",
      weaponType: "sword",
      spriteId: "sword",
      palettes: [
        { k: "#282a40", "1": "#e2e8f0", "2": "#94a3b8", w: "#ffffff", g: "#fbbf24", b: "#ec4899" },
        { k: "#1e3a5f", "1": "#bae6fd", "2": "#38bdf8", w: "#ffffff", g: "#fde047", b: "#3b82f6" },
      ],
    },
    {
      name: "クレイモア",
      weaponType: "greatsword",
      spriteId: "greatsword",
      palettes: [
        { k: "#27272a", "1": "#e4e4e7", "2": "#a1a1aa", w: "#ffffff", g: "#f59e0b", b: "#dc2626" },
        { k: "#3b1d52", "1": "#e9d5ff", "2": "#a855f7", w: "#ffffff", g: "#fbbf24", b: "#db2777" },
      ],
    },
    {
      name: "リボンランス",
      weaponType: "spear",
      spriteId: "spear",
      palettes: [
        { k: "#2d2638", "1": "#f1f5f9", "2": "#94a3b8", w: "#ffffff", g: "#fbbf24", b: "#f43f5e" },
        { k: "#1e3a5f", "1": "#ccfbf1", "2": "#2dd4bf", w: "#ffffff", g: "#facc15", b: "#8b5cf6" },
      ],
    },
    {
      name: "スターライトワンド",
      weaponType: "staff",
      spriteId: "staff",
      palettes: [
        { k: "#3b1d4a", "1": "#f9a8d4", "2": "#db2777", w: "#ffffff", g: "#fde047", b: "#9333ea" },
        { k: "#172554", "1": "#7dd3fc", "2": "#0284c7", w: "#ffffff", g: "#fbbf24", b: "#4f46e5" },
      ],
    },
    {
      name: "シャドウダガー",
      weaponType: "dagger",
      spriteId: "dagger",
      palettes: [
        { k: "#1f1233", "1": "#c084fc", "2": "#7e22ce", w: "#f3e8ff", g: "#fbbf24", b: "#3b0764" },
      ],
    },
    {
      name: "クリスタルブレード",
      weaponType: "sword",
      spriteId: "sword",
      palettes: [
        { k: "#172554", "1": "#38bdf8", "2": "#0284c7", w: "#e0f2fe", g: "#f472b6", b: "#1e3a8a" },
      ],
    },
    {
      name: "ドラゴンスレイヤー",
      weaponType: "greatsword",
      spriteId: "greatsword",
      palettes: [
        { k: "#3b0a18", "1": "#fb7185", "2": "#e11d48", w: "#ffe4e6", g: "#fde047", b: "#881337" },
      ],
    },
    {
      name: "ホーリーランス",
      weaponType: "spear",
      spriteId: "spear",
      palettes: [
        { k: "#4a3008", "1": "#fef08a", "2": "#eab308", w: "#ffffff", g: "#fde047", b: "#f43f5e" },
      ],
    },
    {
      name: "アークメイジスタッフ",
      weaponType: "staff",
      spriteId: "staff",
      palettes: [
        { k: "#172554", "1": "#67e8f9", "2": "#0891b2", w: "#ffffff", g: "#fbbf24", b: "#6d28d9" },
      ],
    },
    {
      name: "ハートダガー",
      weaponType: "dagger",
      spriteId: "heart_dagger",
      palettes: [
        { k: "#5c1931", "1": "#f472b6", "2": "#db2777", w: "#ffffff", g: "#fbbf24", b: "#e11d48" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", w: "#ffffff", g: "#fde047", b: "#38bdf8" },
      ],
    },
    {
      name: "忍び苦無・クナイ",
      weaponType: "dagger",
      spriteId: "kunai",
      palettes: [
        { k: "#1f2937", "1": "#94a3b8", "2": "#475569", w: "#e2e8f0", g: "#dc2626", b: "#7f1d1d" },
        { k: "#2e1065", "1": "#c084fc", "2": "#7e22ce", w: "#f3e8ff", g: "#f43f5e", b: "#4c1d95" },
      ],
    },
    {
      name: "エンジェルレイピア",
      weaponType: "sword",
      spriteId: "angel_rapier",
      palettes: [
        { k: "#283044", "1": "#e2e8f0", "2": "#94a3b8", w: "#ffffff", g: "#fbbf24", b: "#38bdf8" },
        { k: "#5c1931", "1": "#fbcfe8", "2": "#f472b6", w: "#ffffff", g: "#fde047", b: "#ec4899" },
      ],
    },
    {
      name: "妖刀・桜吹雪",
      weaponType: "sword",
      spriteId: "sakura_katana",
      palettes: [
        { k: "#5c1931", "1": "#fbcfe8", "2": "#f472b6", w: "#ffffff", g: "#fbbf24", b: "#db2777" },
        { k: "#172554", "1": "#93c5fd", "2": "#3b82f6", w: "#ffffff", g: "#fde047", b: "#1d4ed8" },
      ],
    },
    {
      name: "キャンディポップハンマー",
      weaponType: "greatsword",
      spriteId: "candy_hammer",
      palettes: [
        { k: "#6b2646", "1": "#f9a8d4", "2": "#ec4899", w: "#fffbeb", g: "#fde047", b: "#f472b6" },
        { k: "#115e59", "1": "#6ee7b7", "2": "#10b981", w: "#fffbeb", g: "#fde047", b: "#34d399" },
      ],
    },
    {
      name: "デビルサイズ",
      weaponType: "greatsword",
      spriteId: "devil_scythe",
      palettes: [
        { k: "#2b0910", "1": "#dc2626", "2": "#7f1d1d", w: "#fca5a5", g: "#fbbf24", b: "#1e1b29" },
        { k: "#2e1065", "1": "#9333ea", "2": "#581c87", w: "#d8b4fe", g: "#fbbf24", b: "#1e1b29" },
      ],
    },
    {
      name: "フリルパラソルランス",
      weaponType: "spear",
      spriteId: "parasol_lance",
      palettes: [
        { k: "#6b2646", "1": "#f9a8d4", "2": "#ec4899", w: "#ffffff", g: "#fbbf24", b: "#f43f5e" },
        { k: "#1e3a5f", "1": "#93c5fd", "2": "#3b82f6", w: "#ffffff", g: "#fde047", b: "#60a5fa" },
      ],
    },
    {
      name: "青龍偃月刀",
      weaponType: "spear",
      spriteId: "dragon_guandao",
      palettes: [
        { k: "#164e63", "1": "#38bdf8", "2": "#0284c7", w: "#e0f2fe", g: "#fbbf24", b: "#dc2626" },
        { k: "#450a0a", "1": "#fb7185", "2": "#e11d48", w: "#ffe4e6", g: "#fbbf24", b: "#991b1b" },
      ],
    },
    {
      name: "マジカルハートステッキ",
      weaponType: "staff",
      spriteId: "heart_scepter",
      palettes: [
        { k: "#6b1742", "1": "#ec4899", "2": "#db2777", w: "#ffffff", g: "#fde047", b: "#f472b6" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047", b: "#7dd3fc" },
      ],
    },
    {
      name: "お祓い大幣",
      weaponType: "staff",
      spriteId: "onusa_wand",
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff", g: "#fbbf24", b: "#92400e" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#ffffff", g: "#fde047", b: "#92400e" },
      ],
    },
  ],

  head: [
    {
      name: "ビッグリボン",
      spriteId: "ribbon",
      baseStats: { maxHp: 16, critRate: 0.03 },
      palettes: [
        { k: "#5c1931", "1": "#ff4d7e", "2": "#cc295a", b: "#ff8fab", w: "#ffe5ec" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", b: "#93c5fd", w: "#eff6ff" },
        { k: "#5c3b09", "1": "#fbbf24", "2": "#d97706", b: "#fde68a", w: "#fffbeb" },
      ],
    },
    {
      name: "猫耳カチューシャ",
      spriteId: "cat_ears",
      baseStats: { maxHp: 12, critRate: 0.06 },
      palettes: [
        { k: "#261c30", "1": "#443652", b: "#ff9ebb" },
        { k: "#594854", "1": "#fff5f8", b: "#ff8fb3" },
        { k: "#5c3415", "1": "#f59e0b", b: "#ffadad" },
      ],
    },
    {
      name: "魔女のとんがり帽",
      spriteId: "witch_hat",
      baseStats: { maxHp: 22, critRate: 0.05 },
      palettes: [
        { k: "#241438", "1": "#6d28d9", "2": "#4c1d95", g: "#fbbf24", b: "#f43f5e" },
        { k: "#172554", "1": "#1d4ed8", "2": "#1e3a8a", g: "#fde047", b: "#38bdf8" },
      ],
    },
    {
      name: "プリンセスティアラ",
      spriteId: "tiara",
      baseStats: { maxHp: 26, critRate: 0.04 },
      palettes: [
        { k: "#5c3b09", g: "#fbbf24", "1": "#fef08a", b: "#f43f5e" },
        { k: "#1e3a5f", g: "#cbd5e1", "1": "#f8fafc", b: "#38bdf8" },
      ],
    },
    {
      name: "メイドカチューシャ",
      spriteId: "maid_band",
      baseStats: { maxHp: 18, critRate: 0.04 },
      palettes: [
        { k: "#272030", "1": "#3b3047", w: "#ffffff" },
        { k: "#4a1c34", "1": "#be185d", w: "#fff1f2" },
      ],
    },
    {
      name: "ヴァルキリーヘルム",
      spriteId: "knight_helm",
      baseStats: { maxHp: 32, critRate: 0.06 },
      palettes: [
        { k: "#273142", "1": "#cbd5e1", "2": "#64748b", w: "#ffffff", g: "#fbbf24", b: "#38bdf8" },
        { k: "#4a2511", "1": "#fde68a", "2": "#d97706", w: "#ffffff", g: "#fef08a", b: "#f43f5e" },
      ],
    },
    {
      name: "森の花冠",
      spriteId: "flower_crown",
      baseStats: { maxHp: 20, critRate: 0.07 },
      palettes: [
        { k: "#1e4229", g: "#4ade80", "1": "#ff8fab", "2": "#fbbf24", b: "#ffffff" },
        { k: "#1e3a5f", g: "#34d399", "1": "#93c5fd", "2": "#c084fc", b: "#ffffff" },
      ],
    },
    {
      name: "トロピカル髪飾り",
      spriteId: "swim_hairpin",
      baseStats: { maxHp: 18, critRate: 0.06 },
      palettes: [
        { k: "#5c1a30", "1": "#ff5686", "2": "#de2e62", g: "#34d366", b: "#fee256" },
        { k: "#5c2d0c", "1": "#fb923c", "2": "#ea580c", g: "#34d366", b: "#fef08a" },
        { k: "#163a5f", "1": "#38bdf8", "2": "#0284c7", g: "#34d366", b: "#fef08a" },
      ],
    },
    {
      name: "セーラー髪飾り",
      spriteId: "sailor_hairpin",
      baseStats: { maxHp: 20, critRate: 0.05 },
      palettes: [
        { k: "#172554", "1": "#1e3a5f", "2": "#0f172a", w: "#ffffff", g: "#fbbf24" },
        { k: "#4c0519", "1": "#9f1239", "2": "#881337", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "ホワイトシェル髪飾り",
      spriteId: "white_bikini_hairpin",
      baseStats: { maxHp: 20, critRate: 0.07 },
      palettes: [
        { k: "#4a5672", "1": "#ffffff", "2": "#cbd8ec", g: "#fde05c", b: "#7dd3fc" },
      ],
    },
    {
      name: "お風呂タオル巻き",
      spriteId: "bath_head_towel",
      baseStats: { maxHp: 24, critRate: 0.05 },
      palettes: [
        { k: "#4e5c7a", "1": "#ffffff", "2": "#cedcf0", b: "#7dd3fc" },
      ],
    },
    {
      name: "レースヘアバンド",
      spriteId: "cami_headband",
      baseStats: { maxHp: 20, critRate: 0.05 },
      palettes: [
        { k: "#6c3e56", "1": "#ffe8f0", "2": "#f4bad0", w: "#fffdfa", b: "#ff76a6" },
        { k: "#312e81", "1": "#ede9fe", "2": "#c4b5fd", w: "#ffffff", b: "#a855f7" },
      ],
    },
    {
      name: "パステルベレー帽",
      spriteId: "casual_beret",
      baseStats: { maxHp: 22, critRate: 0.06 },
      palettes: [
        { k: "#2e364e", "1": "#f2d2a4", "2": "#cea26a" },
        { k: "#4c0519", "1": "#fb7185", "2": "#be123c" },
        { k: "#1e3a5f", "1": "#93c5fd", "2": "#2563eb" },
      ],
    },
    {
      name: "ゴシックヘッドドレス",
      spriteId: "goth_headdress",
      baseStats: { maxHp: 30, critRate: 0.08 },
      palettes: [
        { k: "#120e1c", "1": "#2e283e", "2": "#1c182a", w: "#ffffff", b: "#dc2644" },
        { k: "#1e1b4b", "1": "#312e81", "2": "#1e1b4b", w: "#ffffff", b: "#60a5fa" },
      ],
    },
    {
      name: "マジカルスターリボン",
      spriteId: "magical_ribbon",
      baseStats: { maxHp: 24, critRate: 0.08 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", g: "#fde047" },
        { k: "#713f12", "1": "#facc15", "2": "#ca8a04", g: "#fef08a" },
      ],
    },
    {
      name: "うさ耳リボンカチューシャ",
      spriteId: "cafe_bunny_ears",
      baseStats: { maxHp: 22, critRate: 0.06 },
      palettes: [
        { k: "#6b2646", "1": "#ff85b3", "2": "#ec4899", w: "#fffafa" },
        { k: "#14532d", "1": "#34d399", "2": "#059669", w: "#fffafa" },
      ],
    },
    {
      name: "天使の輪",
      spriteId: "angel_halo",
      baseStats: { maxHp: 34, critRate: 0.05 },
      palettes: [
        { k: "#713f12", "1": "#fde047", "2": "#eab308", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#7dd3fc", "2": "#0284c7", w: "#ffffff" },
      ],
    },
    {
      name: "ナースキャップ",
      spriteId: "nurse_cap",
      baseStats: { maxHp: 32, critRate: 0.04 },
      palettes: [
        { k: "#6b2646", "1": "#ff7aa2", "2": "#f43f5e", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", w: "#ffffff" },
      ],
    },
    {
      name: "ネオンホロバイザー",
      spriteId: "cyber_visor",
      baseStats: { maxHp: 22, critRate: 0.09 },
      palettes: [
        { k: "#0f172a", "1": "#22d3ee", "2": "#0891b2" },
        { k: "#0f172a", "1": "#f43f5e", "2": "#be123c" },
        { k: "#0f172a", "1": "#4ade80", "2": "#16a34a" },
      ],
    },
    {
      name: "額当てリボン",
      spriteId: "kunoichi_headband",
      baseStats: { maxHp: 24, critRate: 0.08 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#cbd5e1" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#cbd5e1" },
      ],
    },
    {
      name: "デビルホーン",
      spriteId: "devil_horns",
      baseStats: { maxHp: 20, critRate: 0.10 },
      palettes: [
        { k: "#2b0910", "1": "#dc2626", "2": "#7f1d1d" },
        { k: "#1e0a33", "1": "#9333ea", "2": "#581c87" },
      ],
    },
    {
      name: "軍帽",
      spriteId: "military_cap",
      baseStats: { maxHp: 30, critRate: 0.06 },
      palettes: [
        { k: "#1f291c", "1": "#4d6142", "2": "#2c3a26", g: "#fbbf24" },
        { k: "#0f172a", "1": "#25406b", "2": "#172554", g: "#fbbf24" },
      ],
    },
    {
      name: "パイレーツ三角帽",
      spriteId: "pirate_hat",
      baseStats: { maxHp: 28, critRate: 0.09 },
      palettes: [
        { k: "#0f172a", "1": "#b91c1c", "2": "#1e293b", g: "#fbbf24" },
        { k: "#0f172a", "1": "#7e22ce", "2": "#1e293b", g: "#fbbf24" },
      ],
    },
    {
      name: "和風リボン髪飾り",
      spriteId: "miko_ribbon",
      baseStats: { maxHp: 26, critRate: 0.08 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff", g: "#fbbf24" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "お団子カバー",
      spriteId: "china_buns",
      baseStats: { maxHp: 24, critRate: 0.09 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", g: "#fbbf24" },
        { k: "#0f172a", "1": "#0284c7", "2": "#1e3a8a", g: "#fbbf24" },
        { k: "#14532d", "1": "#059669", "2": "#064e3b", g: "#fbbf24" },
      ],
    },
    {
      name: "チアリボン",
      spriteId: "cheer_ribbon",
      baseStats: { maxHp: 24, critRate: 0.08 },
      palettes: [
        { k: "#7f1d1d", "1": "#ef4444", "2": "#dc2626", w: "#ffffff", g: "#fbbf24" },
        { k: "#1e3a8a", "1": "#3b82f6", "2": "#1d4ed8", w: "#ffffff", g: "#fde047" },
        { k: "#831843", "1": "#ec4899", "2": "#be185d", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "アイドルミニクラウン",
      spriteId: "idol_crown",
      baseStats: { maxHp: 26, critRate: 0.08 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
        { k: "#581c87", "1": "#a855f7", "2": "#7e22ce", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "キョンシーお札帽",
      spriteId: "jiangshi_hat",
      baseStats: { maxHp: 26, critRate: 0.09 },
      palettes: [
        { k: "#0c4a6e", "1": "#252c48", "2": "#1e293b", g: "#fde047", b: "#dc2626" },
        { k: "#3b0764", "1": "#4c1d95", "2": "#1e1b29", g: "#fde047", b: "#dc2626" },
      ],
    },
    {
      name: "ポリスキャップ",
      spriteId: "police_cap",
      baseStats: { maxHp: 30, critRate: 0.07 },
      palettes: [
        { k: "#172554", "1": "#1d4ed8", "2": "#1e293b", g: "#fbbf24" },
        { k: "#18181b", "1": "#27272a", "2": "#09090b", g: "#fbbf24" },
      ],
    },
  ],

  body: [
    {
      name: "冒険者チュニック",
      spriteId: "tunic",
      baseStats: { def: 3, maxHp: 22 },
      palettes: [
        { k: "#1f4232", "1": "#34d399", "2": "#059669", b: "#fbbf24", w: "#ffffff" },
        { k: "#571d38", "1": "#fb7185", "2": "#e11d48", b: "#fde047", w: "#fff5f8" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", b: "#f472b6", w: "#ffffff" },
      ],
    },
    {
      name: "クラシックメイド服",
      spriteId: "maid",
      baseStats: { def: 4, maxHp: 26 },
      palettes: [
        { k: "#231b2e", "1": "#3a2e4a", "2": "#231b2e", b: "#ff5c8a", w: "#ffffff" },
        { k: "#1e293b", "1": "#334155", "2": "#1e293b", b: "#38bdf8", w: "#f8fafc" },
      ],
    },
    {
      name: "星詠みのローブ",
      spriteId: "robe",
      baseStats: { def: 3, maxHp: 30 },
      palettes: [
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", g: "#fbbf24", b: "#38bdf8" },
        { k: "#172554", "1": "#2563eb", "2": "#1e40af", g: "#fde047", b: "#f472b6" },
      ],
    },
    {
      name: "乙女のプレートメイル",
      spriteId: "armor",
      baseStats: { def: 7, maxHp: 34 },
      palettes: [
        { k: "#334155", "1": "#cbd5e1", "2": "#94a3b8", w: "#ffffff", g: "#fbbf24", b: "#f43f5e" },
        { k: "#5c3b09", "1": "#fde68a", "2": "#f59e0b", w: "#ffffff", g: "#fffbeb", b: "#ec4899" },
      ],
    },
    {
      name: "レンジャージャケット",
      spriteId: "jacket",
      baseStats: { def: 5, maxHp: 28 },
      palettes: [
        { k: "#1e3a28", "1": "#22c55e", "2": "#15803d", w: "#fffbeb", b: "#f43f5e", g: "#fbbf24" },
        { k: "#3b1c2e", "1": "#db2777", "2": "#9d174d", w: "#fff5f8", b: "#fde047", g: "#fbbf24" },
      ],
    },
    {
      name: "プリンセスドレス",
      spriteId: "dress",
      baseStats: { def: 5, maxHp: 38 },
      palettes: [
        { k: "#571d38", "1": "#f9a8d4", "2": "#ec4899", w: "#ffffff", b: "#f43f5e", g: "#fde047" },
        { k: "#1e3a5f", "1": "#93c5fd", "2": "#3b82f6", w: "#ffffff", b: "#60a5fa", g: "#fde047" },
      ],
    },
    {
      name: "サマー水着（上）",
      spriteId: "swim_top",
      baseStats: { def: 3, maxHp: 24 },
      palettes: [
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", b: "#fde047" },
        { k: "#571d38", "1": "#fb7185", "2": "#e11d48", w: "#ffffff", b: "#fde047" },
        { k: "#14532d", "1": "#34d399", "2": "#059669", w: "#ffffff", b: "#fde047" },
      ],
    },
    {
      name: "セーラー服",
      spriteId: "sailor_top",
      baseStats: { def: 5, maxHp: 30 },
      palettes: [
        { k: "#172554", "1": "#1e3a5f", "2": "#0f172a", w: "#ffffff", b: "#ef4444" },
        { k: "#14532d", "1": "#047857", "2": "#064e3b", w: "#ffffff", b: "#ef4444" },
      ],
    },
    {
      name: "ホワイトビキニ（上）",
      spriteId: "white_bikini_top",
      baseStats: { def: 3, maxHp: 26 },
      palettes: [
        { k: "#4a5672", "1": "#ffffff", "2": "#cbd8ec", g: "#fde05c" },
      ],
    },
    {
      name: "バスタオル（上）",
      spriteId: "bath_towel_top",
      baseStats: { def: 4, maxHp: 32 },
      palettes: [
        { k: "#4e5c7a", "1": "#ffffff", "2": "#cedcf0", b: "#7dd3fc" },
      ],
    },
    {
      name: "フリルキャミソール",
      spriteId: "camisole_top",
      baseStats: { def: 3, maxHp: 26 },
      palettes: [
        { k: "#6c3e56", "1": "#ffe8f0", "2": "#f4bad0", w: "#fffdfa", b: "#ff76a6" },
      ],
    },
    {
      name: "カーディガン＆Tシャツ",
      spriteId: "casual_top",
      baseStats: { def: 5, maxHp: 30 },
      palettes: [
        { k: "#2e364e", "1": "#93c5fd", "2": "#60a5fa", w: "#ffffff", b: "#ef4444" },
      ],
    },
    {
      name: "ゴスロリブラウス",
      spriteId: "goth_top",
      baseStats: { def: 6, maxHp: 36 },
      palettes: [
        { k: "#120e1c", "1": "#2e283e", "2": "#1c182a", w: "#ffffff", b: "#dc2644" },
      ],
    },
    {
      name: "魔法少女トップス",
      spriteId: "magical_top",
      baseStats: { def: 5, maxHp: 32 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "パフカフェブラウス",
      spriteId: "cafe_blouse",
      baseStats: { def: 4, maxHp: 30 },
      palettes: [
        { k: "#6b2646", "1": "#ff85b3", "2": "#ec4899", w: "#fffafa" },
        { k: "#14532d", "1": "#34d399", "2": "#059669", w: "#fffafa" },
      ],
    },
    {
      name: "セラフチュニック",
      spriteId: "angel_tunic",
      baseStats: { def: 6, maxHp: 42 },
      palettes: [
        { k: "#475569", "1": "#fde047", "2": "#eab308", w: "#ffffff" },
      ],
    },
    {
      name: "ナースワンピース（上）",
      spriteId: "nurse_top",
      baseStats: { def: 6, maxHp: 40 },
      palettes: [
        { k: "#6b2646", "1": "#ff7aa2", "2": "#f43f5e", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", w: "#ffffff" },
      ],
    },
    {
      name: "クロップドテックジャケット",
      spriteId: "cyber_jacket",
      baseStats: { def: 5, maxHp: 30 },
      palettes: [
        { k: "#0f172a", "1": "#22d3ee", "2": "#1e293b" },
        { k: "#0f172a", "1": "#f43f5e", "2": "#1e293b" },
      ],
    },
    {
      name: "忍び装束＆紅マフラー",
      spriteId: "kunoichi_top",
      baseStats: { def: 5, maxHp: 32 },
      palettes: [
        { k: "#172554", "1": "#dc2626", "2": "#232e52", g: "#fbbf24" },
        { k: "#172554", "1": "#9333ea", "2": "#232e52", g: "#fbbf24" },
      ],
    },
    {
      name: "ヴァンパイアコルセット",
      spriteId: "devil_corset",
      baseStats: { def: 6, maxHp: 34 },
      palettes: [
        { k: "#180a12", "1": "#dc2626", "2": "#1e1b29", g: "#fbbf24" },
        { k: "#180a12", "1": "#9333ea", "2": "#1e1b29", g: "#fbbf24" },
      ],
    },
    {
      name: "士官ショートジャケット",
      spriteId: "military_jacket",
      baseStats: { def: 8, maxHp: 38 },
      palettes: [
        { k: "#1f291c", "1": "#4d6142", "2": "#2c3a26", g: "#fbbf24", w: "#ffffff" },
        { k: "#0f172a", "1": "#25406b", "2": "#172554", g: "#fbbf24", w: "#ffffff" },
      ],
    },
    {
      name: "海賊ブラウス＆ベスト",
      spriteId: "pirate_top",
      baseStats: { def: 6, maxHp: 36 },
      palettes: [
        { k: "#450a0a", "1": "#b91c1c", "2": "#7f1d1d", w: "#fffbeb", g: "#fbbf24" },
        { k: "#3b0764", "1": "#7e22ce", "2": "#581c87", w: "#fffbeb", g: "#fbbf24" },
      ],
    },
    {
      name: "和モダン巫女白衣",
      spriteId: "miko_top",
      baseStats: { def: 5, maxHp: 34 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff", g: "#fbbf24" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "チャイナドレス（上）",
      spriteId: "china_top",
      baseStats: { def: 5, maxHp: 34 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", g: "#fbbf24" },
        { k: "#0f172a", "1": "#0284c7", "2": "#1e3a8a", g: "#fbbf24" },
        { k: "#14532d", "1": "#059669", "2": "#064e3b", g: "#fbbf24" },
      ],
    },
    {
      name: "チアユニフォーム（上）",
      spriteId: "cheer_top",
      baseStats: { def: 5, maxHp: 32 },
      palettes: [
        { k: "#7f1d1d", "1": "#ef4444", "2": "#dc2626", w: "#ffffff", g: "#fbbf24" },
        { k: "#1e3a8a", "1": "#3b82f6", "2": "#1d4ed8", w: "#ffffff", g: "#fde047" },
        { k: "#831843", "1": "#ec4899", "2": "#be185d", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "ステージフリルベスト",
      spriteId: "idol_top",
      baseStats: { def: 5, maxHp: 34 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
        { k: "#581c87", "1": "#a855f7", "2": "#7e22ce", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "道士チャイナコート",
      spriteId: "jiangshi_coat",
      baseStats: { def: 6, maxHp: 36 },
      palettes: [
        { k: "#0c4a6e", "1": "#0ea5e9", "2": "#1e293b", g: "#fde047" },
        { k: "#3b0764", "1": "#9333ea", "2": "#1e1b29", g: "#fde047" },
      ],
    },
    {
      name: "ポリスシャツ＆ネクタイ",
      spriteId: "police_shirt",
      baseStats: { def: 7, maxHp: 38 },
      palettes: [
        { k: "#172554", "1": "#1d4ed8", "2": "#1e293b", w: "#ffffff", g: "#fbbf24" },
        { k: "#18181b", "1": "#27272a", "2": "#09090b", w: "#ffffff", g: "#fbbf24" },
      ],
    },
  ],

  arms: [
    {
      name: "レザーグローブ",
      spriteId: "gloves",
      baseStats: { atk: 4, attackSpeed: 0.04 },
      palettes: [
        { k: "#451a03", "1": "#b45309", "2": "#78350f", b: "#fbbf24" },
        { k: "#501b36", "1": "#db2777", "2": "#9d174d", b: "#fbcfe8" },
      ],
    },
    {
      name: "フリルカフス",
      spriteId: "frill_cuffs",
      baseStats: { atk: 3, attackSpeed: 0.08 },
      palettes: [
        { k: "#4a1c34", "1": "#f472b6", w: "#ffffff" },
        { k: "#231b2e", "1": "#3b3047", w: "#ffffff" },
      ],
    },
    {
      name: "ナイトガントレット",
      spriteId: "gauntlets",
      baseStats: { atk: 7, attackSpeed: 0.03 },
      palettes: [
        { k: "#334155", "1": "#cbd5e1", "2": "#94a3b8", w: "#ffffff", g: "#fbbf24" },
        { k: "#5c3b09", "1": "#fde047", "2": "#d97706", w: "#ffffff", g: "#fef9c3" },
      ],
    },
    {
      name: "ミサンガ（腕）",
      spriteId: "wrist_misanga",
      baseStats: { atk: 4, attackSpeed: 0.07 },
      palettes: [
        { k: "#4e2230", "1": "#fb6280", "2": "#2dd4bf", b: "#fee047" },
        { k: "#1e3a5f", "1": "#38bdf8", "2": "#f472b6", b: "#fde047" },
      ],
    },
    {
      name: "ブレスレット",
      spriteId: "bracelet",
      baseStats: { atk: 5, attackSpeed: 0.06 },
      palettes: [
        { k: "#5c263f", "1": "#f9a8d4", w: "#ffffff", g: "#fbbf24" },
        { k: "#1e3a5f", "1": "#7dd3fc", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "ホワイトシェルブレス",
      spriteId: "white_shell_bracelet",
      baseStats: { atk: 5, attackSpeed: 0.08 },
      palettes: [
        { k: "#4a5672", "1": "#ffffff", "2": "#cbd8ec", g: "#fde05c" },
      ],
    },
    {
      name: "ふわふわリストバンド",
      spriteId: "bath_wristband",
      baseStats: { atk: 4, attackSpeed: 0.09 },
      palettes: [
        { k: "#4e5c7a", "1": "#ffffff", "2": "#cedcf0", b: "#7dd3fc" },
      ],
    },
    {
      name: "レースシュシュ",
      spriteId: "cami_scrunchie",
      baseStats: { atk: 4, attackSpeed: 0.08 },
      palettes: [
        { k: "#6c3e56", "1": "#ffe8f0", "2": "#f4bad0", w: "#fffdfa", b: "#ff76a6" },
      ],
    },
    {
      name: "カジュアル腕時計",
      spriteId: "casual_watch",
      baseStats: { atk: 5, attackSpeed: 0.07 },
      palettes: [
        { k: "#2e364e", "1": "#fbbf24", "2": "#784224", w: "#ffffff" },
      ],
    },
    {
      name: "ゴシックレースカフス",
      spriteId: "goth_cuffs",
      baseStats: { atk: 6, attackSpeed: 0.08 },
      palettes: [
        { k: "#120e1c", "1": "#2e283e", w: "#ffffff", b: "#dc2644" },
      ],
    },
    {
      name: "スターリストカフス",
      spriteId: "magical_cuffs",
      baseStats: { atk: 5, attackSpeed: 0.10 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "ホイップフリル",
      spriteId: "cafe_wrist_frill",
      baseStats: { atk: 4, attackSpeed: 0.09 },
      palettes: [
        { k: "#6b2646", "1": "#ff85b3", w: "#fffafa" },
        { k: "#14532d", "1": "#34d399", w: "#fffafa" },
      ],
    },
    {
      name: "フェザーバングル",
      spriteId: "angel_bangle",
      baseStats: { atk: 6, attackSpeed: 0.08 },
      palettes: [
        { k: "#713f12", "1": "#fde047", w: "#ffffff" },
      ],
    },
    {
      name: "ハートナースバンド",
      spriteId: "nurse_band",
      baseStats: { atk: 5, attackSpeed: 0.08 },
      palettes: [
        { k: "#6b2646", "1": "#ff7aa2", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#60a5fa", w: "#ffffff" },
      ],
    },
    {
      name: "サイバーアームバンド",
      spriteId: "cyber_band",
      baseStats: { atk: 6, attackSpeed: 0.12 },
      palettes: [
        { k: "#0f172a", "1": "#22d3ee", "2": "#1e293b" },
        { k: "#0f172a", "1": "#f43f5e", "2": "#1e293b" },
      ],
    },
    {
      name: "忍び手甲",
      spriteId: "kunoichi_guards",
      baseStats: { atk: 8, attackSpeed: 0.09 },
      palettes: [
        { k: "#172554", "1": "#dc2626", "2": "#232e52", w: "#cbd5e1" },
        { k: "#172554", "1": "#9333ea", "2": "#232e52", w: "#cbd5e1" },
      ],
    },
    {
      name: "バットウィングブレス",
      spriteId: "devil_bracelets",
      baseStats: { atk: 9, attackSpeed: 0.07 },
      palettes: [
        { k: "#180a12", "1": "#dc2626", "2": "#1e1b29" },
        { k: "#180a12", "1": "#9333ea", "2": "#1e1b29" },
      ],
    },
    {
      name: "タクティカルリストストラップ",
      spriteId: "military_gloves",
      baseStats: { atk: 8, attackSpeed: 0.06 },
      palettes: [
        { k: "#1f291c", "1": "#4d6142", "2": "#5c4028", g: "#fbbf24" },
        { k: "#0f172a", "1": "#25406b", "2": "#1e293b", g: "#fbbf24" },
      ],
    },
    {
      name: "ゴールドカフス",
      spriteId: "pirate_cuffs",
      baseStats: { atk: 8, attackSpeed: 0.08 },
      palettes: [
        { k: "#451a03", "1": "#78350f", g: "#fbbf24" },
      ],
    },
    {
      name: "紅白組紐カフス",
      spriteId: "miko_cuffs",
      baseStats: { atk: 7, attackSpeed: 0.09 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", w: "#ffffff", g: "#fbbf24" },
        { k: "#2e1065", "1": "#7c3aed", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "チャイナリストカフス",
      spriteId: "china_cuffs",
      baseStats: { atk: 8, attackSpeed: 0.10 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", g: "#fbbf24" },
        { k: "#0f172a", "1": "#0284c7", g: "#fbbf24" },
        { k: "#14532d", "1": "#059669", g: "#fbbf24" },
      ],
    },
    {
      name: "チアリストバンド",
      spriteId: "cheer_bands",
      baseStats: { atk: 6, attackSpeed: 0.11 },
      palettes: [
        { k: "#7f1d1d", "1": "#ef4444", w: "#ffffff", g: "#fbbf24" },
        { k: "#1e3a8a", "1": "#3b82f6", w: "#ffffff", g: "#fde047" },
        { k: "#831843", "1": "#ec4899", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "キラキラリストバンド",
      spriteId: "idol_bands",
      baseStats: { atk: 6, attackSpeed: 0.12 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", w: "#ffffff", g: "#fde047" },
        { k: "#581c87", "1": "#a855f7", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "キョンシー萌え袖カフス",
      spriteId: "jiangshi_sleeves",
      baseStats: { atk: 8, attackSpeed: 0.10 },
      palettes: [
        { k: "#0c4a6e", "1": "#0ea5e9", "2": "#1e293b", g: "#fde047" },
        { k: "#3b0764", "1": "#9333ea", "2": "#1e1b29", g: "#fde047" },
      ],
    },
    {
      name: "ポリスレザーグローブ",
      spriteId: "police_gloves",
      baseStats: { atk: 9, attackSpeed: 0.08 },
      palettes: [
        { k: "#0f172a", "1": "#27272a", "2": "#09090b", g: "#fbbf24" },
      ],
    },
  ],

  waist: [
    {
      name: "プリーツスカート",
      spriteId: "skirt_pleated",
      baseStats: { moveSpeed: 10, pickupRange: 18 },
      palettes: [
        { k: "#4c1d36", "1": "#f43f5e", "2": "#be123c", b: "#fda4af" },
        { k: "#1e3a5f", "1": "#3b82f6", "2": "#1d4ed8", b: "#bfdbfe" },
        { k: "#14532d", "1": "#22c55e", "2": "#15803d", b: "#bbf7d0" },
      ],
    },
    {
      name: "フリルスカート",
      spriteId: "skirt_frill",
      baseStats: { moveSpeed: 12, pickupRange: 26 },
      palettes: [
        { k: "#231b2e", "1": "#3a2e4a", "2": "#241b30", b: "#ff5c8a", w: "#ffffff" },
        { k: "#571d38", "1": "#f9a8d4", "2": "#ec4899", b: "#fde047", w: "#ffffff" },
      ],
    },
    {
      name: "冒険者ベルトポーチ",
      spriteId: "belt_pouch",
      baseStats: { moveSpeed: 14, pickupRange: 34 },
      palettes: [
        { k: "#451a03", "1": "#d97706", "2": "#92400e", b: "#78350f", g: "#fbbf24" },
      ],
    },
    {
      name: "バトルスカート",
      spriteId: "skirt_knight",
      baseStats: { moveSpeed: 8, pickupRange: 20 },
      palettes: [
        { k: "#334155", "1": "#cbd5e1", "2": "#64748b", w: "#ffffff", g: "#fbbf24" },
      ],
    },
    {
      name: "プリンセスリボンサッシュ",
      spriteId: "ribbon_sash",
      baseStats: { moveSpeed: 15, pickupRange: 38 },
      palettes: [
        { k: "#571d38", "1": "#f9a8d4", "2": "#db2777", b: "#ff4d7e", w: "#ffffff", g: "#fde047" },
        { k: "#2e1065", "1": "#c4b5fd", "2": "#7c3aed", b: "#f472b6", w: "#ffffff", g: "#fbbf24" },
      ],
    },
    {
      name: "サマー水着（下）",
      spriteId: "swim_bottom",
      baseStats: { moveSpeed: 16, pickupRange: 28 },
      palettes: [
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", b: "#fde047" },
        { k: "#571d38", "1": "#fb7185", "2": "#e11d48", w: "#ffffff", b: "#fde047" },
        { k: "#14532d", "1": "#34d399", "2": "#059669", w: "#ffffff", b: "#fde047" },
      ],
    },
    {
      name: "セーラースカート",
      spriteId: "sailor_skirt",
      baseStats: { moveSpeed: 13, pickupRange: 24 },
      palettes: [
        { k: "#172554", "1": "#1e3a5f", "2": "#0f172a", w: "#ffffff" },
        { k: "#1e293b", "1": "#334155", "2": "#0f172a", w: "#ffffff" },
        { k: "#4c0519", "1": "#881337", "2": "#4c0519", w: "#ffffff" },
      ],
    },
    {
      name: "ホワイトビキニ（下）",
      spriteId: "white_bikini_bottom",
      baseStats: { moveSpeed: 18, pickupRange: 30 },
      palettes: [
        { k: "#4a5672", "1": "#ffffff", "2": "#cbd8ec", g: "#fde05c" },
      ],
    },
    {
      name: "バスタオル（下）",
      spriteId: "bath_towel_bottom",
      baseStats: { moveSpeed: 15, pickupRange: 32 },
      palettes: [
        { k: "#4e5c7a", "1": "#ffffff", "2": "#cedcf0", b: "#7dd3fc" },
      ],
    },
    {
      name: "フリルショートパンツ",
      spriteId: "cami_shorts",
      baseStats: { moveSpeed: 16, pickupRange: 28 },
      palettes: [
        { k: "#6c3e56", "1": "#ffe8f0", "2": "#f4bad0", w: "#fffdfa", b: "#ff76a6" },
        { k: "#312e81", "1": "#ede9fe", "2": "#c4b5fd", w: "#ffffff", b: "#a855f7" },
      ],
    },
    {
      name: "デニムミニスカート",
      spriteId: "casual_denim_skirt",
      baseStats: { moveSpeed: 15, pickupRange: 30 },
      palettes: [
        { k: "#2e364e", "1": "#4f86d6", "2": "#305ca8", g: "#fbbf24" },
        { k: "#18181b", "1": "#3f3f46", "2": "#18181b", g: "#fbbf24" },
      ],
    },
    {
      name: "ゴスロリパニエスカート",
      spriteId: "goth_skirt",
      baseStats: { moveSpeed: 14, pickupRange: 40 },
      palettes: [
        { k: "#120e1c", "1": "#2e283e", "2": "#1c182a", w: "#ffffff", b: "#dc2644" },
        { k: "#1e1b4b", "1": "#312e81", "2": "#1e1b4b", w: "#ffffff", b: "#60a5fa" },
      ],
    },
    {
      name: "2段フリルマジカルスカート",
      spriteId: "magical_skirt",
      baseStats: { moveSpeed: 16, pickupRange: 34 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
        { k: "#713f12", "1": "#facc15", "2": "#ca8a04", w: "#ffffff", g: "#fef08a" },
      ],
    },
    {
      name: "ギンガムエプロンスカート",
      spriteId: "cafe_apron_skirt",
      baseStats: { moveSpeed: 16, pickupRange: 42 },
      palettes: [
        { k: "#6b2646", "1": "#ff85b3", "2": "#ec4899", w: "#ffffff" },
        { k: "#14532d", "1": "#34d399", "2": "#059669", w: "#ffffff" },
      ],
    },
    {
      name: "フェザーシフォンスカート",
      spriteId: "angel_skirt",
      baseStats: { moveSpeed: 18, pickupRange: 38 },
      palettes: [
        { k: "#475569", "1": "#fde047", "2": "#eab308", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#7dd3fc", "2": "#0284c7", w: "#ffffff" },
      ],
    },
    {
      name: "プリーツナーススカート",
      spriteId: "nurse_skirt",
      baseStats: { moveSpeed: 14, pickupRange: 34 },
      palettes: [
        { k: "#6b2646", "1": "#ff7aa2", "2": "#f43f5e", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", w: "#ffffff" },
      ],
    },
    {
      name: "テックベルト＆プリーツミニ",
      spriteId: "cyber_skirt",
      baseStats: { moveSpeed: 20, pickupRange: 32 },
      palettes: [
        { k: "#0f172a", "1": "#22d3ee", "2": "#1e293b" },
        { k: "#0f172a", "1": "#f43f5e", "2": "#1e293b" },
      ],
    },
    {
      name: "帯＆スリット忍びスカート",
      spriteId: "kunoichi_skirt",
      baseStats: { moveSpeed: 22, pickupRange: 30 },
      palettes: [
        { k: "#172554", "1": "#dc2626", "2": "#232e52", g: "#fbbf24" },
        { k: "#172554", "1": "#9333ea", "2": "#232e52", g: "#fbbf24" },
      ],
    },
    {
      name: "アシンメトリーデビルスカート",
      spriteId: "devil_skirt",
      baseStats: { moveSpeed: 17, pickupRange: 36 },
      palettes: [
        { k: "#180a12", "1": "#dc2626", "2": "#1e1b29", g: "#fbbf24" },
        { k: "#180a12", "1": "#9333ea", "2": "#1e1b29", g: "#fbbf24" },
      ],
    },
    {
      name: "ミリタリーカーゴミニ",
      spriteId: "military_skirt",
      baseStats: { moveSpeed: 14, pickupRange: 44 },
      palettes: [
        { k: "#1f291c", "1": "#4d6142", "2": "#2c3a26", g: "#fbbf24" },
        { k: "#0f172a", "1": "#25406b", "2": "#172554", g: "#fbbf24" },
      ],
    },
    {
      name: "クロスベルト海賊スカート",
      spriteId: "pirate_skirt",
      baseStats: { moveSpeed: 16, pickupRange: 46 },
      palettes: [
        { k: "#0f172a", "1": "#b91c1c", "2": "#1e293b", g: "#fbbf24" },
        { k: "#0f172a", "1": "#7e22ce", "2": "#1e293b", g: "#fbbf24" },
      ],
    },
    {
      name: "ミニ緋袴スカート",
      spriteId: "miko_hakama",
      baseStats: { moveSpeed: 16, pickupRange: 38 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff", g: "#fbbf24" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "スリットチャイナスカート",
      spriteId: "china_skirt",
      baseStats: { moveSpeed: 21, pickupRange: 34 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", g: "#fbbf24" },
        { k: "#0f172a", "1": "#0284c7", "2": "#1e3a8a", g: "#fbbf24" },
        { k: "#14532d", "1": "#059669", "2": "#064e3b", g: "#fbbf24" },
      ],
    },
    {
      name: "チアプリーツスカート",
      spriteId: "cheer_skirt",
      baseStats: { moveSpeed: 19, pickupRange: 36 },
      palettes: [
        { k: "#7f1d1d", "1": "#ef4444", "2": "#dc2626", w: "#ffffff", g: "#fbbf24" },
        { k: "#1e3a8a", "1": "#3b82f6", "2": "#1d4ed8", w: "#ffffff", g: "#fde047" },
        { k: "#831843", "1": "#ec4899", "2": "#be185d", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "多段フリルチェックミニ",
      spriteId: "idol_skirt",
      baseStats: { moveSpeed: 18, pickupRange: 38 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
        { k: "#581c87", "1": "#a855f7", "2": "#7e22ce", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "タッセル道士スカート",
      spriteId: "jiangshi_skirt",
      baseStats: { moveSpeed: 20, pickupRange: 36 },
      palettes: [
        { k: "#0c4a6e", "1": "#0ea5e9", "2": "#1e293b", g: "#fde047", b: "#dc2626" },
        { k: "#3b0764", "1": "#9333ea", "2": "#1e1b29", g: "#fde047", b: "#dc2626" },
      ],
    },
    {
      name: "装備ベルト＆タイトミニ",
      spriteId: "police_skirt",
      baseStats: { moveSpeed: 17, pickupRange: 40 },
      palettes: [
        { k: "#172554", "1": "#1d4ed8", "2": "#1e293b", g: "#fbbf24" },
        { k: "#18181b", "1": "#27272a", "2": "#09090b", g: "#fbbf24" },
      ],
    },
  ],

  feet: [
    {
      name: "レザーブーツ",
      spriteId: "boots",
      baseStats: { moveSpeed: 12, dodge: 0.03 },
      palettes: [
        { k: "#3b1c0e", "1": "#9a4a24", "2": "#6e3214", b: "#d97736" },
        { k: "#2e1a2b", "1": "#6b3759", "2": "#47213a", b: "#ff8fb3" },
      ],
    },
    {
      name: "ニーソ＆ローファー",
      spriteId: "kneesocks",
      baseStats: { moveSpeed: 15, dodge: 0.05 },
      palettes: [
        { k: "#231b2e", "1": "#332940", "2": "#6b2737", b: "#3b141e" },
        { k: "#3b2c38", "1": "#ffffff", "2": "#d9467e", b: "#831843" },
      ],
    },
    {
      name: "パステルスニーカー",
      spriteId: "sneakers",
      baseStats: { moveSpeed: 20, dodge: 0.04 },
      palettes: [
        { k: "#4a1c34", "1": "#ff7aa2", b: "#ffd1e3", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#38bdf8", b: "#bae6fd", w: "#ffffff" },
      ],
    },
    {
      name: "ナイトグリーヴ",
      spriteId: "greaves",
      baseStats: { moveSpeed: 10, dodge: 0.06 },
      palettes: [
        { k: "#334155", "1": "#cbd5e1", "2": "#64748b", b: "#fbbf24", w: "#ffffff" },
      ],
    },
    {
      name: "リボンヒール",
      spriteId: "heels",
      baseStats: { moveSpeed: 18, dodge: 0.08 },
      palettes: [
        { k: "#571d38", "1": "#f43f5e", "2": "#be123c", b: "#fda4af", w: "#fff5f8" },
        { k: "#1e3a5f", "1": "#38bdf8", "2": "#0284c7", b: "#bae6fd", w: "#f0f9ff" },
      ],
    },
    {
      name: "ミサンガ（足）",
      spriteId: "ankle_misanga",
      baseStats: { moveSpeed: 22, dodge: 0.07 },
      palettes: [
        { k: "#4e2230", "1": "#fb6280", "2": "#2dd4bf", b: "#fee047" },
        { k: "#1e3a5f", "1": "#38bdf8", "2": "#f472b6", b: "#fde047" },
      ],
    },
    {
      name: "ルーズソックス＆学生靴",
      spriteId: "loose_socks",
      baseStats: { moveSpeed: 16, dodge: 0.06 },
      palettes: [
        { k: "#3b1c0e", "1": "#6b341a", "2": "#451a03", w: "#ffffff" },
        { k: "#18181b", "1": "#27272a", "2": "#09090b", w: "#ffffff" },
      ],
    },
    {
      name: "ホワイトビーチサンダル",
      spriteId: "white_sandals",
      baseStats: { moveSpeed: 21, dodge: 0.08 },
      palettes: [
        { k: "#4a5672", "1": "#ffffff", "2": "#cbd8ec", g: "#fde05c" },
      ],
    },
    {
      name: "もこもこルームスリッパ",
      spriteId: "bath_slippers",
      baseStats: { moveSpeed: 17, dodge: 0.09 },
      palettes: [
        { k: "#4e5c7a", "1": "#ffffff", "2": "#cedcf0", b: "#7dd3fc" },
      ],
    },
    {
      name: "もこもこソックス",
      spriteId: "cami_socks",
      baseStats: { moveSpeed: 19, dodge: 0.07 },
      palettes: [
        { k: "#6c3e56", "1": "#ffe8f0", "2": "#f4bad0", w: "#fffdfa" },
        { k: "#1e3a5f", "1": "#e0f2fe", "2": "#7dd3fc", w: "#ffffff" },
      ],
    },
    {
      name: "キャンバススニーカー",
      spriteId: "casual_shoes",
      baseStats: { moveSpeed: 22, dodge: 0.06 },
      palettes: [
        { k: "#2e364e", "1": "#ef4444", "2": "#b91c1c", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#3b82f6", "2": "#1d4ed8", w: "#ffffff" },
      ],
    },
    {
      name: "ゴシックレースニーソ＆厚底靴",
      spriteId: "goth_shoes",
      baseStats: { moveSpeed: 16, dodge: 0.09 },
      palettes: [
        { k: "#120e1c", "1": "#2e283e", "2": "#1c182a", w: "#ffffff", b: "#dc2644" },
      ],
    },
    {
      name: "ハートバックルブーツ",
      spriteId: "magical_boots",
      baseStats: { moveSpeed: 20, dodge: 0.07 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff", g: "#fde047" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "いちご靴＆白タイツ",
      spriteId: "cafe_shoes",
      baseStats: { moveSpeed: 19, dodge: 0.07 },
      palettes: [
        { k: "#571d38", "1": "#f43f5e", "2": "#be123c", w: "#ffffff" },
        { k: "#451a03", "1": "#92400e", "2": "#78350f", w: "#ffffff" },
      ],
    },
    {
      name: "羽付きレースサンダル",
      spriteId: "angel_sandals",
      baseStats: { moveSpeed: 22, dodge: 0.10 },
      palettes: [
        { k: "#713f12", "1": "#fde047", "2": "#eab308", w: "#ffffff" },
      ],
    },
    {
      name: "白ストッキング＆ナース靴",
      spriteId: "nurse_shoes",
      baseStats: { moveSpeed: 18, dodge: 0.08 },
      palettes: [
        { k: "#6b2646", "1": "#ff7aa2", "2": "#f43f5e", w: "#ffffff" },
        { k: "#1e3a5f", "1": "#60a5fa", "2": "#2563eb", w: "#ffffff" },
      ],
    },
    {
      name: "ネオン厚底ブーツ",
      spriteId: "cyber_boots",
      baseStats: { moveSpeed: 24, dodge: 0.08 },
      palettes: [
        { k: "#0f172a", "1": "#22d3ee", "2": "#1e293b" },
        { k: "#0f172a", "1": "#f43f5e", "2": "#1e293b" },
      ],
    },
    {
      name: "網ニーソ＆忍び足袋ブーツ",
      spriteId: "kunoichi_boots",
      baseStats: { moveSpeed: 25, dodge: 0.11 },
      palettes: [
        { k: "#172554", "1": "#dc2626", "2": "#232e52", w: "#ffffff" },
        { k: "#172554", "1": "#9333ea", "2": "#232e52", w: "#ffffff" },
      ],
    },
    {
      name: "編み上げダークブーツ",
      spriteId: "devil_boots",
      baseStats: { moveSpeed: 19, dodge: 0.09 },
      palettes: [
        { k: "#180a12", "1": "#dc2626", "2": "#1e1b29" },
        { k: "#180a12", "1": "#9333ea", "2": "#1e1b29" },
      ],
    },
    {
      name: "コンバットブーツ",
      spriteId: "military_boots",
      baseStats: { moveSpeed: 17, dodge: 0.08 },
      palettes: [
        { k: "#27180c", "1": "#5c4028", "2": "#3b2716" },
      ],
    },
    {
      name: "折り返し海賊ブーツ",
      spriteId: "pirate_boots",
      baseStats: { moveSpeed: 20, dodge: 0.08 },
      palettes: [
        { k: "#451a03", "1": "#78350f", "2": "#451a03", g: "#fbbf24" },
      ],
    },
    {
      name: "白足袋＆和モダン草履",
      spriteId: "miko_boots",
      baseStats: { moveSpeed: 21, dodge: 0.09 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff" },
        { k: "#2e1065", "1": "#7c3aed", "2": "#5b21b6", w: "#ffffff" },
      ],
    },
    {
      name: "白ソックス＆カンフーシューズ",
      spriteId: "china_shoes",
      baseStats: { moveSpeed: 24, dodge: 0.10 },
      palettes: [
        { k: "#450a0a", "1": "#dc2626", "2": "#991b1b", w: "#ffffff", g: "#fbbf24" },
        { k: "#0f172a", "1": "#0284c7", "2": "#1e3a8a", w: "#ffffff", g: "#fbbf24" },
        { k: "#14532d", "1": "#059669", "2": "#064e3b", w: "#ffffff", g: "#fbbf24" },
      ],
    },
    {
      name: "ラインソックス＆チアスニーカー",
      spriteId: "cheer_sneakers",
      baseStats: { moveSpeed: 24, dodge: 0.08 },
      palettes: [
        { k: "#7f1d1d", "1": "#ef4444", "2": "#dc2626", w: "#ffffff" },
        { k: "#1e3a8a", "1": "#3b82f6", "2": "#1d4ed8", w: "#ffffff" },
        { k: "#831843", "1": "#ec4899", "2": "#be185d", w: "#ffffff" },
      ],
    },
    {
      name: "アイドル編み上げブーツ",
      spriteId: "idol_boots",
      baseStats: { moveSpeed: 23, dodge: 0.08 },
      palettes: [
        { k: "#6b1742", "1": "#ff5ca8", "2": "#db2777", w: "#ffffff" },
        { k: "#0c4a6e", "1": "#38bdf8", "2": "#0284c7", w: "#ffffff" },
        { k: "#581c87", "1": "#a855f7", "2": "#7e22ce", w: "#ffffff" },
      ],
    },
    {
      name: "道士シューズ＆白タイツ",
      spriteId: "jiangshi_shoes",
      baseStats: { moveSpeed: 23, dodge: 0.11 },
      palettes: [
        { k: "#0c4a6e", "1": "#0ea5e9", "2": "#1e293b", w: "#ffffff", g: "#fde047" },
        { k: "#3b0764", "1": "#9333ea", "2": "#1e1b29", w: "#ffffff", g: "#fde047" },
      ],
    },
    {
      name: "ポリスタイツ＆ブーツ",
      spriteId: "police_boots",
      baseStats: { moveSpeed: 21, dodge: 0.08 },
      palettes: [
        { k: "#0f172a", "1": "#1d4ed8", "2": "#18181b" },
        { k: "#0f172a", "1": "#27272a", "2": "#09090b" },
      ],
    },
  ],
};

// ランダムオプション候補（Rare以上に付与）
const RANDOM_OP_POOL = [
  { key: "attackSpeed", label: "攻撃速度", min: 0.05, max: 0.14, format: (v) => `+${Math.round(v * 100)}%` },
  { key: "reachPct", label: "攻撃リーチ", min: 0.06, max: 0.16, format: (v) => `+${Math.round(v * 100)}%` },
  { key: "expBonus", label: "経験値獲得", min: 0.08, max: 0.22, format: (v) => `+${Math.round(v * 100)}%` },
  { key: "critRate", label: "クリティカル率", min: 0.03, max: 0.09, format: (v) => `+${Math.round(v * 100)}%` },
  { key: "moveSpeed", label: "移動速度", min: 6, max: 18, format: (v) => `+${Math.round(v)}` },
  { key: "maxHp", label: "最大HP", min: 12, max: 35, format: (v) => `+${Math.round(v)}` },
  { key: "atk", label: "攻撃力", min: 3, max: 10, format: (v) => `+${Math.round(v)}` },
  { key: "pickupRange", label: "回収範囲", min: 5, max: 14, format: (v) => `+${Math.round(v)}` },
];

let uidCounter = 1;
function genItemId() {
  return `itm_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function formatRandomOp(op) {
  const def = RANDOM_OP_POOL.find((o) => o.key === op.key);
  if (!def) return `${op.key} +${op.value}`;
  return `${def.label} ${def.format(op.value)}`;
}

export function createItem({ slot, templateIndex = null, paletteIndex = null, rarity = "common", stagePower = 1.0 }) {
  const list = ITEM_TEMPLATES[slot];
  const tpl = templateIndex !== null ? list[templateIndex % list.length] : pickRandom(list);
  const pal = paletteIndex !== null ? tpl.palettes[paletteIndex % tpl.palettes.length] : pickRandom(tpl.palettes);
  const rarDef = RARITIES[rarity] || RARITIES.common;

  const baseStats = {};
  const scale = rarDef.mult * stagePower;

  if (slot === "weapon") {
    const wt = WEAPON_TYPES[tpl.weaponType];
    baseStats.atk = Math.max(1, Math.round(wt.baseAtk * scale));
    baseStats.critRate = wt.critRate;
  } else {
    for (const [k, v] of Object.entries(tpl.baseStats)) {
      if (k === "critRate" || k === "dodge" || k === "attackSpeed") {
        baseStats[k] = Number((v * Math.sqrt(scale)).toFixed(3));
      } else if (k === "pickupRange") {
        baseStats[k] = Math.max(4, Math.round(v * 0.4 * Math.sqrt(scale)));
      } else {
        baseStats[k] = Math.max(1, Math.round(v * scale));
      }
    }
  }

  // Rare以上にランダムOPを付与
  const randomOps = [];
  const usedKeys = new Set();
  for (let i = 0; i < rarDef.opCount; i++) {
    const candidates = RANDOM_OP_POOL.filter((o) => !usedKeys.has(o.key));
    if (!candidates.length) break;
    const chosen = pickRandom(candidates);
    usedKeys.add(chosen.key);
    const rawVal = chosen.min + Math.random() * (chosen.max - chosen.min);
    const val = chosen.max < 1 ? Number(rawVal.toFixed(3)) : Math.round(rawVal);
    randomOps.push({ key: chosen.key, value: val });
  }

  return {
    id: genItemId(),
    slot,
    name: tpl.name,
    spriteId: tpl.spriteId,
    weaponType: tpl.weaponType || null,
    palette: { ...pal },
    rarity: rarDef.id,
    level: 0, // +0, +1, +2...
    locked: false,
    baseStats,
    randomOps,
  };
}

// 強化レベル（+1ごとに基本ステータス+10%）を反映した実効ステータス
export function getEffectiveItemStats(item) {
  const lvMult = 1 + (item.level || 0) * 0.1;
  const stats = {};
  for (const [k, v] of Object.entries(item.baseStats || {})) {
    if (k === "critRate" || k === "dodge" || k === "attackSpeed") {
      stats[k] = Number((v * lvMult).toFixed(3));
    } else if (k === "pickupRange") {
      stats[k] = Math.round(v * (1 + (item.level || 0) * 0.03));
    } else {
      stats[k] = Math.round(v * lvMult);
    }
  }
  return stats;
}

export function getUpgradeCost(item) {
  const rar = RARITIES[item.rarity] || RARITIES.common;
  return Math.round(rar.sellBase * 1.4 * Math.pow(1.45, item.level || 0));
}

// 指定レアリティを Lv.0 → level まで強化するのに必要な累計ゴールド
export function getTotalUpgradeInvestment(rarityId, level) {
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  let total = 0;
  for (let i = 0; i < lv; i++) {
    total += getUpgradeCost({ rarity: rarityId, level: i });
  }
  return total;
}

// 強化引き継ぎ後の到達レベルを算出（移し替え方式・低レア→高レアは投資額換算で抜け道防止）
export function getTransferResultLevel(fromItem, toItem) {
  if (
    !fromItem ||
    !toItem ||
    fromItem.id === toItem.id ||
    fromItem.slot !== toItem.slot ||
    fromItem.locked ||
    (fromItem.level || 0) <= 0
  ) {
    return 0;
  }
  const fromLv = Math.floor(fromItem.level || 0);
  const toLv = Math.floor(toItem.level || 0);
  const fromRar = RARITIES[fromItem.rarity] || RARITIES.common;
  const toRar = RARITIES[toItem.rarity] || RARITIES.common;

  let convertedLv = 0;
  if (fromRar.sellBase >= toRar.sellBase) {
    convertedLv = fromLv;
  } else {
    const invested = getTotalUpgradeInvestment(fromItem.rarity, fromLv);
    let spent = 0;
    while (convertedLv < fromLv) {
      const stepCost = getUpgradeCost({ rarity: toItem.rarity, level: convertedLv });
      if (spent + stepCost > invested) break;
      spent += stepCost;
      convertedLv += 1;
    }
  }
  return convertedLv > toLv ? convertedLv : 0;
}

// 所持ゴールド内で最大 maxSteps 段階の連続強化プランを算出
export function getMultiUpgradePlan(item, gold, maxSteps = 5) {
  const baseLv = Math.floor(item?.level || 0);
  let remaining = Math.max(0, Math.floor(Number(gold) || 0));
  let steps = 0;
  let totalCost = 0;
  while (steps < maxSteps) {
    const cost = getUpgradeCost({ rarity: item?.rarity, level: baseLv + steps });
    if (remaining < cost) break;
    remaining -= cost;
    totalCost += cost;
    steps += 1;
  }
  return { steps, totalCost, targetLevel: baseLv + steps };
}

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary"];

export function getNextRarity(rarityId) {
  const idx = RARITY_ORDER.indexOf(rarityId);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1];
}

export function getSynthesizeCost(item) {
  const nextId = getNextRarity(item?.rarity);
  if (!nextId) return 0;
  return Math.round(RARITIES[nextId].sellBase * 0.8);
}

// 仕立て（レアリティ昇格）に使える同名・同部位・同レアの未装備・未ロック素材一覧（強化値が低い順）
export function getSynthesizeMaterials(item, inventory, equippedMap) {
  if (!item || !Array.isArray(inventory) || !getNextRarity(item.rarity)) return [];
  const equippedIdSet = new Set(Object.values(equippedMap || {}));
  return inventory
    .filter(
      (c) =>
        c &&
        c.id !== item.id &&
        c.slot === item.slot &&
        c.name === item.name &&
        c.rarity === item.rarity &&
        !c.locked &&
        !equippedIdSet.has(c.id)
    )
    .sort((a, b) => (a.level || 0) - (b.level || 0));
}

// 装備を1段階上のレアリティへ昇格（強化レベル・染色カラー・既存OP維持＋不足OP枠を追加抽選）
export function applyItemSynthesize(item) {
  const nextId = getNextRarity(item?.rarity);
  if (!nextId) return false;
  const oldRar = RARITIES[item.rarity] || RARITIES.common;
  const newRar = RARITIES[nextId];
  const ratio = newRar.mult / oldRar.mult;

  const nextStats = {};
  for (const [k, v] of Object.entries(item.baseStats || {})) {
    if (item.slot === "weapon" && k === "critRate") {
      nextStats[k] = v;
    } else if (k === "critRate" || k === "dodge" || k === "attackSpeed") {
      nextStats[k] = Number((v * Math.sqrt(ratio)).toFixed(3));
    } else if (k === "pickupRange") {
      nextStats[k] = Math.max(4, Math.round(v * Math.sqrt(ratio)));
    } else {
      nextStats[k] = Math.max(1, Math.round(v * ratio));
    }
  }
  item.baseStats = nextStats;

  if (!Array.isArray(item.randomOps)) item.randomOps = [];
  const usedKeys = new Set(item.randomOps.map((o) => o.key));
  while (item.randomOps.length < newRar.opCount) {
    const candidates = RANDOM_OP_POOL.filter((o) => !usedKeys.has(o.key));
    if (!candidates.length) break;
    const chosen = pickRandom(candidates);
    usedKeys.add(chosen.key);
    const rawVal = chosen.min + Math.random() * (chosen.max - chosen.min);
    const val = chosen.max < 1 ? Number(rawVal.toFixed(3)) : Math.round(rawVal);
    item.randomOps.push({ key: chosen.key, value: val });
  }

  delete item.pendingRandomOps;
  item.rarity = nextId;
  return true;
}

export function getSellPrice(item) {
  const rar = RARITIES[item.rarity] || RARITIES.common;
  return Math.round(rar.sellBase * (1 + (item.level || 0) * 0.35));
}

export function getRerollCost(item) {
  const rar = RARITIES[item.rarity] || RARITIES.common;
  return Math.round(rar.sellBase * 1.15);
}

// 装備カラーカスタム（染色）用プリセット
export const DYE_COLORS = [
  { id: "cherry", name: "チェリーピンク", hex: "#ff5ca8" },
  { id: "crimson", name: "クリムゾン", hex: "#dc2626" },
  { id: "amber", name: "サンゴールド", hex: "#f59e0b" },
  { id: "mint", name: "ミントグリーン", hex: "#34d399" },
  { id: "sky", name: "スカイブルー", hex: "#38bdf8" },
  { id: "navy", name: "ロイヤルネイビー", hex: "#1d4ed8" },
  { id: "lavender", name: "ラベンダー", hex: "#a855f7" },
  { id: "snow", name: "スノーホワイト", hex: "#f8fafc" },
  { id: "midnight", name: "ミッドナイト", hex: "#2e283e" },
];

export function getDyeCost() {
  return 40;
}

export function applyItemDye(item, hex) {
  if (!item || !item.palette) return false;
  if (!item.originalPalette) {
    item.originalPalette = { ...item.palette };
  }
  if (!hex) {
    item.palette = { ...item.originalPalette };
    item.dyedHex = null;
    return true;
  }
  item.palette = { ...item.originalPalette, "1": hex };
  item.dyedHex = hex;
  return true;
}

// Rare以上の装備のランダムOP候補を新規抽選して返す（変更前/変更後の比較選択用）
export function rollCandidateRandomOps(item) {
  const rar = RARITIES[item.rarity] || RARITIES.common;
  if (rar.opCount <= 0) return null;
  const randomOps = [];
  const usedKeys = new Set();
  for (let i = 0; i < rar.opCount; i++) {
    const candidates = RANDOM_OP_POOL.filter((o) => !usedKeys.has(o.key));
    if (!candidates.length) break;
    const chosen = pickRandom(candidates);
    usedKeys.add(chosen.key);
    const rawVal = chosen.min + Math.random() * (chosen.max - chosen.min);
    const val = chosen.max < 1 ? Number(rawVal.toFixed(3)) : Math.round(rawVal);
    randomOps.push({ key: chosen.key, value: val });
  }
  return randomOps;
}

// Rare以上の装備のランダムOPを再抽選する（ハクスラ厳選機能）
export function rerollRandomOps(item) {
  const nextOps = rollCandidateRandomOps(item);
  if (!nextOps) return false;
  item.randomOps = nextOps;
  return true;
}

// ステージのドロップテーブルからランダム装備を1つ生成（stageLootPool指定時は65%でステージ注目装備から抽選）
export function rollLootItem(rarityWeights, stagePower = 1.0, stageLootPool = null) {
  const total = Object.values(rarityWeights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let chosenRarity = "common";
  for (const [rar, w] of Object.entries(rarityWeights)) {
    r -= w;
    if (r <= 0) {
      chosenRarity = rar;
      break;
    }
  }
  // 武器を少し出やすく（25%）、他5部位を各15%
  const slotRoll = Math.random();
  let slot;
  if (slotRoll < 0.25) {
    slot = "weapon";
  } else {
    const armorSlots = ["head", "body", "arms", "waist", "feet"];
    slot = pickRandom(armorSlots);
  }

  let templateIndex = null;
  if (stageLootPool && Math.random() < 0.65) {
    const list = ITEM_TEMPLATES[slot] || [];
    const matchedIndices = [];
    if (slot === "weapon" && Array.isArray(stageLootPool.dropWeapons) && stageLootPool.dropWeapons.length > 0) {
      const wSet = new Set(stageLootPool.dropWeapons);
      list.forEach((tpl, idx) => {
        if (wSet.has(tpl.spriteId)) matchedIndices.push(idx);
      });
    } else if (slot !== "weapon" && Array.isArray(stageLootPool.dropSeries) && stageLootPool.dropSeries.length > 0) {
      const allowedSprites = new Set();
      for (const sid of stageLootPool.dropSeries) {
        const ser = EQUIPMENT_SERIES.find((s) => s.id === sid);
        if (!ser) continue;
        if (ser.parts[slot]) allowedSprites.add(ser.parts[slot]);
        if (Array.isArray(ser.extraParts?.[slot])) {
          for (const ex of ser.extraParts[slot]) allowedSprites.add(ex);
        }
      }
      list.forEach((tpl, idx) => {
        if (allowedSprites.has(tpl.spriteId)) matchedIndices.push(idx);
      });
    }
    if (matchedIndices.length > 0) {
      templateIndex = pickRandom(matchedIndices);
    }
  }

  return createItem({ slot, templateIndex, rarity: chosenRarity, stagePower });
}

// 拠点ショップ用ボックス定義＆抽選ロジック
export const SHOP_BOXES = [
  {
    id: "standard",
    icon: "🎁",
    name: "装備ボックス",
    price: 80,
    desc: "全6部位からランダム装備を1個獲得（Uncommon以上が出やすい）",
    rarityWeights: { common: 18, uncommon: 38, rare: 30, epic: 11, legendary: 3 },
    unownedPriority: false,
  },
  {
    id: "premium",
    icon: "💎",
    name: "プレミアムボックス",
    price: 240,
    desc: "Rare以上確定！Epic・Legendaryが高確率で排出される豪華ボックス",
    rarityWeights: { common: 0, uncommon: 0, rare: 48, epic: 36, legendary: 16 },
    unownedPriority: false,
  },
  {
    id: "wardrobe",
    icon: "👗",
    name: "未所持ピックアップ衣装箱",
    price: 1200,
    desc: "図鑑未登録の防具を優先排出（Rare以上確定・コンプ時は全防具から抽選）",
    rarityWeights: { common: 0, uncommon: 0, rare: 54, epic: 34, legendary: 12 },
    unownedPriority: true,
  },
];

export function rollShopBoxItem(boxId, stagePower = 1.0, discoveredItemKeys = new Set()) {
  const box = SHOP_BOXES.find((b) => b.id === boxId) || SHOP_BOXES[0];
  const total = Object.values(box.rarityWeights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let chosenRarity = "rare";
  for (const [rar, w] of Object.entries(box.rarityWeights)) {
    r -= w;
    if (r <= 0) {
      chosenRarity = rar;
      break;
    }
  }

  if (box.unownedPriority) {
    const armorSlots = ["head", "body", "arms", "waist", "feet"];
    const unownedCandidates = [];
    for (const slot of armorSlots) {
      const list = ITEM_TEMPLATES[slot] || [];
      list.forEach((tpl, templateIndex) => {
        const key = `${slot}:${tpl.name}`;
        if (!discoveredItemKeys.has(key)) {
          unownedCandidates.push({ slot, templateIndex });
        }
      });
    }
    if (unownedCandidates.length > 0) {
      const pick = pickRandom(unownedCandidates);
      return createItem({ slot: pick.slot, templateIndex: pick.templateIndex, rarity: chosenRarity, stagePower });
    }
    const slot = pickRandom(armorSlots);
    return createItem({ slot, rarity: chosenRarity, stagePower });
  }

  return rollLootItem(box.rarityWeights, stagePower);
}

// 装備の実効スコア（インベントリの強さ順ソート用）
export function getItemPowerScore(item) {
  if (!item) return 0;
  const eff = getEffectiveItemStats(item);
  let score = 0;
  score += (eff.atk || 0) * 3.0;
  score += (eff.maxHp || 0) * 0.7;
  score += (eff.def || 0) * 4.0;
  score += (eff.moveSpeed || 0) * 1.2;
  score += (eff.attackSpeed || 0) * 120;
  score += (eff.critRate || 0) * 140;
  score += (eff.dodge || 0) * 140;
  score += (eff.pickupRange || 0) * 0.5;
  for (const op of item.randomOps || []) {
    score += op.value < 1 ? op.value * 120 : op.value * 1.5;
  }
  return Math.round(score);
}

// 装備図鑑の識別キー
export function getItemCodexKey(item) {
  return `${item.slot}:${item.name}`;
}

// 装備図鑑用：全6部位の装備カタログ
export function getItemCodexCatalog() {
  const catalog = {};
  for (const slot of SLOTS) {
    const entries = [];
    for (const tpl of ITEM_TEMPLATES[slot] || []) {
      const wt = tpl.weaponType ? WEAPON_TYPES[tpl.weaponType] : null;
      entries.push({
        key: `${slot}:${tpl.name}`,
        slot,
        name: tpl.name,
        spriteId: tpl.spriteId,
        weaponType: tpl.weaponType || null,
        palette: tpl.palettes[0],
        palettes: tpl.palettes,
        baseStats: wt ? { atk: wt.baseAtk, critRate: wt.critRate } : { ...(tpl.baseStats || {}) },
      });
    }
    catalog[slot] = entries;
  }
  return catalog;
}

const LEGACY_DEFAULT_IDS = new Set([
  "default_head_bare",
  "default_body_bra",
  "default_arms_bare",
  "default_waist_panties",
  "default_feet_bare",
]);

const LEGACY_DEFAULT_KEYS = new Set([
  "head:すっぴん",
  "body:下着(ブラ)",
  "arms:すっぴん",
  "waist:下着(パンツ)",
  "feet:裸足",
]);

// 旧セーブデータに残っているダミーのデフォルト下着アイテムを未装備（インナー扱い）へ移行
export function cleanupLegacyDefaultArmor(state) {
  let changed = false;
  const legacyIds = new Set(LEGACY_DEFAULT_IDS);
  for (const it of state.inventory || []) {
    if (it && (it.isDefault || LEGACY_DEFAULT_IDS.has(it.id))) {
      legacyIds.add(it.id);
    }
  }
  if (Array.isArray(state.inventory)) {
    const before = state.inventory.length;
    state.inventory = state.inventory.filter((it) => it && !legacyIds.has(it.id));
    if (state.inventory.length !== before) changed = true;
  }
  if (state.equipped) {
    for (const slot of SLOTS) {
      if (slot !== "weapon" && legacyIds.has(state.equipped[slot])) {
        state.equipped[slot] = null;
        changed = true;
      }
    }
  }
  if (Array.isArray(state.presets)) {
    for (const preset of state.presets) {
      if (!preset?.equipped) continue;
      for (const slot of SLOTS) {
        if (slot !== "weapon" && legacyIds.has(preset.equipped[slot])) {
          preset.equipped[slot] = null;
          changed = true;
        }
      }
    }
  }
  if (Array.isArray(state.discoveredItems)) {
    const before = state.discoveredItems.length;
    state.discoveredItems = state.discoveredItems.filter((k) => !LEGACY_DEFAULT_KEYS.has(k));
    if (state.discoveredItems.length !== before) changed = true;
  }
  return changed;
}

// 新規プレイ時のスターター装備（防具はすべて未装備＝インナー素体＋着せ替え用スターター装備をボックスに同梱）
export function createStarterInventory() {
  const startWeapon = createItem({ slot: "weapon", templateIndex: 1, paletteIndex: 0, rarity: "common" }); // メイデンソード

  // 着せ替え＆武器種比較用のスターター装備
  const extraRibbon = createItem({ slot: "head", templateIndex: 0, paletteIndex: 0, rarity: "common" }); // 赤リボン
  const extraTunic = createItem({ slot: "body", templateIndex: 0, paletteIndex: 1, rarity: "common" }); // ピンクチュニック
  const extraCuffs = createItem({ slot: "arms", templateIndex: 1, paletteIndex: 0, rarity: "common" }); // フリルカフス
  const extraPleated = createItem({ slot: "waist", templateIndex: 0, paletteIndex: 0, rarity: "common" }); // プリーツスカート
  const extraSocks = createItem({ slot: "feet", templateIndex: 1, paletteIndex: 0, rarity: "common" }); // ニーソ＆ローファー
  const extraDagger = createItem({ slot: "weapon", templateIndex: 0, paletteIndex: 1, rarity: "uncommon" });
  const extraStaff = createItem({ slot: "weapon", templateIndex: 4, paletteIndex: 0, rarity: "uncommon" });
  const extraCatEars = createItem({ slot: "head", templateIndex: 1, paletteIndex: 0, rarity: "uncommon" });
  const extraMaidBody = createItem({ slot: "body", templateIndex: 1, paletteIndex: 0, rarity: "uncommon" });
  const extraFrillSkirt = createItem({ slot: "waist", templateIndex: 1, paletteIndex: 0, rarity: "uncommon" });

  const inventory = [
    startWeapon,
    extraRibbon,
    extraTunic,
    extraCuffs,
    extraPleated,
    extraSocks,
    extraDagger,
    extraStaff,
    extraCatEars,
    extraMaidBody,
    extraFrillSkirt,
  ];

  const equipped = {
    weapon: startWeapon.id,
    head: null,
    body: null,
    arms: null,
    waist: null,
    feet: null,
  };

  return { inventory, equipped };
}
