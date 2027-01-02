// 拠点UI・装備比較・キャラプレビュー・バトルHUD・レベルアップ＆リザルトモーダル

import {
  SLOTS,
  SLOT_LABELS,
  RARITIES,
  WEAPON_TYPES,
  EQUIPMENT_SERIES,
  SHOP_BOXES,
  getItemCodexKey,
  getItemCodexCatalog,
  getItemSeries,
  getActiveSeriesBonuses,
  getSeriesFullSetBonus,
  getWeaponUniqueEffect,
  getWeaponHoldProfile,
  getItemPowerScore,
  getEffectiveItemStats,
  getUpgradeCost,
  getTransferResultLevel,
  getMultiUpgradePlan,
  getNextRarity,
  getSynthesizeCost,
  getSynthesizeMaterials,
  getSellPrice,
  getRerollCost,
  getDyeCost,
  DYE_COLORS,
  formatRandomOp,
} from "./items.js?v=0.2.0";
import { CHAR_W, CHAR_H, WALK_FRAME_COUNT, WALK_ANIM_FPS, HAIR_THEMES, getItemIconDataUrl } from "./sprites.js?v=0.2.0";
import { BASE_ELEMENTS, FUSION_ELEMENTS, ULTIMATE_ELEMENTS, ALL_ELEMENTS } from "./elements.js?v=0.2.0";
import { calculateEquipmentStats } from "./player.js?v=0.2.0";
import { STAGES, normalizeDifficulty, getLayeredThreadCost } from "./stages.js?v=0.2.0";

function getDiscoveredItemCount(st) {
  const set = new Set(st?.discoveredItems || []);
  for (const it of st?.inventory || []) {
    if (it) set.add(getItemCodexKey(it));
  }
  return set.size;
}

function getTotalCodexItemCount() {
  const catalog = getItemCodexCatalog();
  return SLOTS.reduce((sum, s) => sum + (catalog[s]?.length || 0), 0);
}

function hasFourPieceSeriesEquipped(st) {
  if (!st?.equipped || !Array.isArray(st?.inventory)) return false;
  const eqMap = {};
  for (const [slot, id] of Object.entries(st.equipped)) {
    eqMap[slot] = st.inventory.find((i) => i.id === id) || null;
  }
  return getActiveSeriesBonuses(eqMap).some((entry) => entry.count >= 4);
}

function getLayeredActiveCount(st) {
  return SLOTS.filter((s) => Boolean(st?.layered?.[s])).length;
}

function getSavedPresetCount(st) {
  return Array.isArray(st?.presets) ? st.presets.filter(Boolean).length : 0;
}

// 実績（アチーブメント）＆報酬ゴールド＆解除パッシブ定義（全40種）
export const ACHIEVEMENTS = [
  // --- 討伐・戦闘 ---
  {
    id: "kills_100",
    title: "駆け出しサバイバー",
    desc: "累計で敵を100体撃破する",
    reward: 120,
    passive: { label: "攻撃力 +5", stats: { atk: 5 } },
    check: (st) => (st.career?.totalKills || 0) >= 100,
    progress: (st) => `${Math.min(100, st.career?.totalKills || 0)} / 100`,
  },
  {
    id: "kills_500",
    title: "歴戦の乙女",
    desc: "累計で敵を500体撃破する",
    reward: 400,
    passive: { label: "攻撃力 +10%", stats: { atkPct: 0.1 } },
    check: (st) => (st.career?.totalKills || 0) >= 500,
    progress: (st) => `${Math.min(500, st.career?.totalKills || 0)} / 500`,
  },
  {
    id: "kills_2000",
    title: "千斬りの戦乙女",
    desc: "累計で敵を2,000体撃破する",
    reward: 900,
    passive: { label: "クリ率 +6% / 攻撃速度 +6%", stats: { critRate: 0.06, attackSpeed: 0.06 } },
    check: (st) => (st.career?.totalKills || 0) >= 2000,
    progress: (st) => `${Math.min(2000, st.career?.totalKills || 0)} / 2000`,
  },
  {
    id: "kills_5000",
    title: "無双のクロゼット姫",
    desc: "累計で敵を5,000体撃破する",
    reward: 1500,
    passive: { label: "攻撃力 +15% / 攻撃速度 +8%", stats: { atkPct: 0.15, attackSpeed: 0.08 } },
    check: (st) => (st.career?.totalKills || 0) >= 5000,
    progress: (st) => `${Math.min(5000, st.career?.totalKills || 0)} / 5000`,
  },
  {
    id: "boss_slayer_5",
    title: "ボスハンター",
    desc: "累計でステージボスを5体撃破する",
    reward: 450,
    passive: { label: "攻撃力 +8 / 防御力 +3", stats: { atk: 8, def: 3 } },
    check: (st) => (st.career?.bossKills || 0) >= 5,
    progress: (st) => `${Math.min(5, st.career?.bossKills || 0)} / 5`,
  },
  {
    id: "boss_slayer_15",
    title: "魔王殺し",
    desc: "累計でステージボスを15体撃破する",
    reward: 1000,
    passive: { label: "攻撃力 +14 / クリ率 +5%", stats: { atk: 14, critRate: 0.05 } },
    check: (st) => (st.career?.bossKills || 0) >= 15,
    progress: (st) => `${Math.min(15, st.career?.bossKills || 0)} / 15`,
  },
  {
    id: "battles_10",
    title: "常連冒険者",
    desc: "バトルに累計10回挑戦する",
    reward: 200,
    passive: { label: "最大HP +18 / 移動速度 +6", stats: { maxHp: 18, moveSpeed: 6 } },
    check: (st) => (st.career?.battlesPlayed || 0) >= 10,
    progress: (st) => `${Math.min(10, st.career?.battlesPlayed || 0)} / 10`,
  },
  {
    id: "battle_lv10",
    title: "急成長の才能",
    desc: "1回のバトルで Lv.10 に到達する",
    reward: 300,
    passive: { label: "経験値獲得 +10% / 回収範囲 +14px", stats: { expBonus: 0.1, pickupRange: 14 } },
    check: (st) => (st.career?.maxBattleLevel || 0) >= 10,
    progress: (st) => `最高 Lv.${Math.min(10, st.career?.maxBattleLevel || 0)} / 10`,
  },
  {
    id: "battle_lv20",
    title: "覚醒せし超新星",
    desc: "1回のバトルで Lv.20 に到達する",
    reward: 750,
    passive: { label: "経験値獲得 +15% / 攻撃力 +10", stats: { expBonus: 0.15, atk: 10 } },
    check: (st) => (st.career?.maxBattleLevel || 0) >= 20,
    progress: (st) => `最高 Lv.${Math.min(20, st.career?.maxBattleLevel || 0)} / 20`,
  },
  {
    id: "all_weapons",
    title: "武器マスター",
    desc: "全5武器種（短剣・片手剣・大剣・槍・魔法杖）すべてでバトルに出撃する",
    reward: 450,
    passive: { label: "攻撃力 +8 / 攻撃リーチ +8%", stats: { atk: 8, reachPct: 0.08 } },
    check: (st) => (st.career?.weaponTypesUsed?.length || 0) >= Object.keys(WEAPON_TYPES).length,
    progress: (st) => `${Math.min(5, st.career?.weaponTypesUsed?.length || 0)} / 5`,
  },

  // --- ステージ攻略・エンドレス ---
  {
    id: "clear_s1",
    title: "草原の覇者",
    desc: "Stage 1「はじまりの草原」をクリアする",
    reward: 150,
    passive: { label: "最大HP +20", stats: { maxHp: 20 } },
    check: (st) => (st.clearedStages || []).includes("meadow"),
  },
  {
    id: "clear_s2",
    title: "黄昏の森の守護者",
    desc: "Stage 2「黄昏の森」をクリアする",
    reward: 300,
    passive: { label: "移動速度 +10 / 回避率 +3%", stats: { moveSpeed: 10, dodge: 0.03 } },
    check: (st) => (st.clearedStages || []).includes("twilight_forest"),
  },
  {
    id: "clear_s3",
    title: "クリスタル竜殺し",
    desc: "Stage 3「クリスタル洞窟」をクリアする",
    reward: 600,
    passive: { label: "防御力 +4 / クリ率 +4%", stats: { def: 4, critRate: 0.04 } },
    check: (st) => (st.clearedStages || []).includes("crystal_cave"),
  },
  {
    id: "clear_all_story",
    title: "三界制覇",
    desc: "Stage 1〜3 をすべてクリアする",
    reward: 700,
    passive: { label: "最大HP +30 / 防御力 +5 / 獲得ゴールド +10%", stats: { maxHp: 30, def: 5, goldBonus: 0.1 } },
    check: (st) => ["meadow", "twilight_forest", "crystal_cave"].every((id) => (st.clearedStages || []).includes(id)),
    progress: (st) => {
      const cnt = ["meadow", "twilight_forest", "crystal_cave"].filter((id) => (st.clearedStages || []).includes(id)).length;
      return `${cnt} / 3`;
    },
  },
  {
    id: "clear_s4",
    title: "星屑の開拓者",
    desc: "Stage 4「星屑の聖域」をクリアする",
    reward: 700,
    passive: { label: "攻撃力 +10 / 経験値 +8%", stats: { atk: 10, expBonus: 0.08 } },
    check: (st) => (st.clearedStages || []).includes("astral_sanctuary"),
  },
  {
    id: "clear_s5",
    title: "常夏のマーメイド",
    desc: "Stage 5「常夏のサンゴビーチ」をクリアする",
    reward: 850,
    passive: { label: "移動速度 +12 / 回避率 +4%", stats: { moveSpeed: 12, dodge: 0.04 } },
    check: (st) => (st.clearedStages || []).includes("coral_beach"),
  },
  {
    id: "clear_s6",
    title: "紅蓮の征服者",
    desc: "Stage 6「紅蓮の溶岩神殿」をクリアする",
    reward: 1100,
    passive: { label: "攻撃力 +15 / クリ率 +5%", stats: { atk: 15, critRate: 0.05 } },
    check: (st) => (st.clearedStages || []).includes("lava_temple"),
  },
  {
    id: "clear_s7",
    title: "夢幻の鏡姫",
    desc: "Stage 7「夢幻のクロゼット回廊」をクリアする",
    reward: 1500,
    passive: { label: "攻撃力 +12% / 最大HP +45", stats: { atkPct: 0.12, maxHp: 45 } },
    check: (st) => (st.clearedStages || []).includes("dream_closet"),
  },
  {
    id: "clear_all_stages",
    title: "七界のクロゼット制覇",
    desc: "Stage 1〜7 をすべてクリアする",
    reward: 2000,
    passive: { label: "攻撃力 +15% / 最大HP +60 / 獲得ゴールド +15%", stats: { atkPct: 0.15, maxHp: 60, goldBonus: 0.15 } },
    check: (st) =>
      ["meadow", "twilight_forest", "crystal_cave", "astral_sanctuary", "coral_beach", "lava_temple", "dream_closet"].every((id) =>
        (st.clearedStages || []).includes(id)
      ),
    progress: (st) => {
      const ids = ["meadow", "twilight_forest", "crystal_cave", "astral_sanctuary", "coral_beach", "lava_temple", "dream_closet"];
      const cnt = ids.filter((id) => (st.clearedStages || []).includes(id)).length;
      return `${cnt} / 7`;
    },
  },
  {
    id: "endless_180",
    title: "星屑の旅人",
    desc: "難易度エンドレスで3分（180秒）以上生存する",
    reward: 800,
    passive: { label: "最大HP +25 / 攻撃力 +6 / 防御力 +3", stats: { maxHp: 25, atk: 6, def: 3 } },
    check: (st) => (st.career?.endlessBestSec || 0) >= 180,
    progress: (st) => `${Math.floor(st.career?.endlessBestSec || 0)}秒 / 180秒`,
  },
  {
    id: "endless_360",
    title: "星海の超越者",
    desc: "難易度エンドレスで6分（360秒）以上生存する",
    reward: 1200,
    passive: { label: "攻撃力 +12% / 最大HP +35", stats: { atkPct: 0.12, maxHp: 35 } },
    check: (st) => (st.career?.endlessBestSec || 0) >= 360,
    progress: (st) => `${Math.floor(st.career?.endlessBestSec || 0)}秒 / 360秒`,
  },
  {
    id: "endless_600",
    title: "永遠の星詠み",
    desc: "難易度エンドレスで10分（600秒）以上生存する",
    reward: 2000,
    passive: { label: "最大HP +50 / 防御力 +6 / 攻撃速度 +10%", stats: { maxHp: 50, def: 6, attackSpeed: 0.1 } },
    check: (st) => (st.career?.endlessBestSec || 0) >= 600,
    progress: (st) => `${Math.floor(st.career?.endlessBestSec || 0)}秒 / 600秒`,
  },

  // --- 着せ替え・装備図鑑・コーデ ---
  {
    id: "codex_20",
    title: "おしゃれ見習い",
    desc: "装備図鑑に20種類以上の装備を登録する",
    reward: 150,
    passive: { label: "移動速度 +8 / 回収範囲 +16px", stats: { moveSpeed: 8, pickupRange: 16 } },
    check: (st) => getDiscoveredItemCount(st) >= 20,
    progress: (st) => `${Math.min(20, getDiscoveredItemCount(st))} / 20`,
  },
  {
    id: "codex_50",
    title: "ファッションリーダー",
    desc: "装備図鑑に50種類以上の装備を登録する",
    reward: 400,
    passive: { label: "回避率 +5% / 経験値獲得 +10%", stats: { dodge: 0.05, expBonus: 0.1 } },
    check: (st) => getDiscoveredItemCount(st) >= 50,
    progress: (st) => `${Math.min(50, getDiscoveredItemCount(st))} / 50`,
  },
  {
    id: "codex_90",
    title: "クロゼットマスター",
    desc: "装備図鑑に90種類以上の装備を登録する",
    reward: 1000,
    passive: { label: "最大HP +30 / 攻撃力 +10 / 獲得ゴールド +12%", stats: { maxHp: 30, atk: 10, goldBonus: 0.12 } },
    check: (st) => getDiscoveredItemCount(st) >= 90,
    progress: (st) => `${Math.min(90, getDiscoveredItemCount(st))} / 90`,
  },
  {
    id: "codex_complete",
    title: "完全なるクロゼット",
    desc: "装備図鑑のすべての装備を登録しコンプリートする",
    reward: 3000,
    passive: { label: "攻撃力 +15% / 最大HP +60 / 回避率 +6%", stats: { atkPct: 0.15, maxHp: 60, dodge: 0.06 } },
    check: (st) => getDiscoveredItemCount(st) >= getTotalCodexItemCount(),
    progress: (st) => `${getDiscoveredItemCount(st)} / ${getTotalCodexItemCount()}`,
  },
  {
    id: "series_full",
    title: "トータルコーディネーター",
    desc: "同じ衣装シリーズの防具を4部位以上同時に装備する",
    reward: 250,
    passive: { label: "回避率 +4% / 攻撃リーチ +6%", stats: { dodge: 0.04, reachPct: 0.06 } },
    check: (st) => Boolean(st.career?.seriesSetAchieved) || hasFourPieceSeriesEquipped(st),
  },
  {
    id: "layered_stylist",
    title: "ミラージュスタイリスト",
    desc: "重ね着（見た目装備）を1部位以上設定する",
    reward: 120,
    passive: { label: "移動速度 +6 / クリ率 +3%", stats: { moveSpeed: 6, critRate: 0.03 } },
    check: (st) => Boolean(st.career?.usedLayered) || getLayeredActiveCount(st) >= 1,
  },
  {
    id: "layered_full",
    title: "全身イリュージョン",
    desc: "重ね着（見た目装備）を5部位以上同時に設定する",
    reward: 300,
    passive: { label: "回避率 +5% / クリ率 +4%", stats: { dodge: 0.05, critRate: 0.04 } },
    check: (st) => Boolean(st.career?.fullLayeredAchieved) || getLayeredActiveCount(st) >= 5,
    progress: (st) => `${Math.min(5, st.career?.fullLayeredAchieved ? 5 : getLayeredActiveCount(st))} / 5`,
  },
  {
    id: "hair_collector",
    title: "カラーチェンジ好き",
    desc: "髪色・瞳カラーを3色以上試す",
    reward: 120,
    passive: { label: "移動速度 +6 / 回避率 +2%", stats: { moveSpeed: 6, dodge: 0.02 } },
    check: (st) => (st.career?.usedHairThemes?.length || 1) >= 3,
    progress: (st) => `${Math.min(3, st.career?.usedHairThemes?.length || 1)} / 3`,
  },
  {
    id: "preset_master",
    title: "マイコーデ設計士",
    desc: "コーデプリセットを3枠すべて保存する",
    reward: 180,
    passive: { label: "最大HP +15 / 回収範囲 +15px", stats: { maxHp: 15, pickupRange: 15 } },
    check: (st) => getSavedPresetCount(st) >= 3,
    progress: (st) => `${Math.min(3, getSavedPresetCount(st))} / 3`,
  },

  // --- 属性覚醒・合成 ---
  {
    id: "all_base_elements",
    title: "四大元素の使い手",
    desc: "基本4属性（火・水・風・雷）をすべて覚醒させる",
    reward: 250,
    passive: { label: "攻撃速度 +6% / 攻撃リーチ +6%", stats: { attackSpeed: 0.06, reachPct: 0.06 } },
    check: (st) => Object.keys(BASE_ELEMENTS).every((id) => (st.discoveredElements || []).includes(id)),
    progress: (st) => {
      const cnt = Object.keys(BASE_ELEMENTS).filter((id) => (st.discoveredElements || []).includes(id)).length;
      return `${cnt} / 4`;
    },
  },
  {
    id: "first_fusion",
    title: "元素錬金術師",
    desc: "いずれかの2属性合成（氷・蒸気など）を覚醒させる",
    reward: 200,
    passive: { label: "攻撃リーチ +8%", stats: { reachPct: 0.08 } },
    check: (st) => Object.keys(FUSION_ELEMENTS).some((id) => (st.discoveredElements || []).includes(id)),
  },
  {
    id: "all_fusions",
    title: "大賢者の秘奥",
    desc: "2属性合成（全6種）をすべて図鑑に登録する",
    reward: 700,
    passive: { label: "攻撃力 +8% / クリ率 +5%", stats: { atkPct: 0.08, critRate: 0.05 } },
    check: (st) => Object.keys(FUSION_ELEMENTS).every((id) => (st.discoveredElements || []).includes(id)),
    progress: (st) => {
      const cnt = Object.keys(FUSION_ELEMENTS).filter((id) => (st.discoveredElements || []).includes(id)).length;
      return `${cnt} / 6`;
    },
  },
  {
    id: "first_ultimate",
    title: "理を超える者",
    desc: "全属性統合（星・創世・混沌のいずれか）を覚醒させる",
    reward: 500,
    passive: { label: "経験値獲得 +15%", stats: { expBonus: 0.15 } },
    check: (st) => Object.keys(ULTIMATE_ELEMENTS).some((id) => (st.discoveredElements || []).includes(id)),
  },
  {
    id: "all_ultimates",
    title: "万象の支配者",
    desc: "究極3系統（星・創世・混沌）をすべて図鑑に登録する",
    reward: 1500,
    passive: { label: "攻撃力 +12% / 攻撃リーチ +12% / 経験値 +15%", stats: { atkPct: 0.12, reachPct: 0.12, expBonus: 0.15 } },
    check: (st) => Object.keys(ULTIMATE_ELEMENTS).every((id) => (st.discoveredElements || []).includes(id)),
    progress: (st) => {
      const cnt = Object.keys(ULTIMATE_ELEMENTS).filter((id) => (st.discoveredElements || []).includes(id)).length;
      return `${cnt} / 3`;
    },
  },

  // --- ハクスラ強化・厳選・ショップ・資産 ---
  {
    id: "upgrade_5",
    title: "名工の鍛冶",
    desc: "いずれかの装備を +5 以上に強化する",
    reward: 350,
    passive: { label: "攻撃速度 +8%", stats: { attackSpeed: 0.08 } },
    check: (st) => (st.career?.maxUpgrade || 0) >= 5 || (st.inventory || []).some((i) => (i.level || 0) >= 5),
  },
  {
    id: "upgrade_10",
    title: "伝説の鍛冶師",
    desc: "いずれかの装備を +10 以上に強化する",
    reward: 850,
    passive: { label: "攻撃力 +12 / 防御力 +5", stats: { atk: 12, def: 5 } },
    check: (st) => (st.career?.maxUpgrade || 0) >= 10 || (st.inventory || []).some((i) => (i.level || 0) >= 10),
  },
  {
    id: "upgrade_total_25",
    title: "不屈のハンマー",
    desc: "装備強化を累計25回行う",
    reward: 500,
    passive: { label: "攻撃力 +9 / 防御力 +4", stats: { atk: 9, def: 4 } },
    check: (st) => (st.career?.totalUpgrades || 0) >= 25,
    progress: (st) => `${Math.min(25, st.career?.totalUpgrades || 0)} / 25`,
  },
  {
    id: "reroll_10",
    title: "妥協なき厳選家",
    desc: "OP再抽選を累計10回行う",
    reward: 350,
    passive: { label: "クリ率 +5% / 攻撃速度 +5%", stats: { critRate: 0.05, attackSpeed: 0.05 } },
    check: (st) => (st.career?.rerollCount || 0) >= 10,
    progress: (st) => `${Math.min(10, st.career?.rerollCount || 0)} / 10`,
  },
  {
    id: "get_legendary",
    title: "黄金の輝き",
    desc: "Legendary装備を所持する",
    reward: 450,
    passive: { label: "獲得ゴールド +15% / 回収範囲 +20px", stats: { goldBonus: 0.15, pickupRange: 20 } },
    check: (st) => (st.inventory || []).some((i) => i.rarity === "legendary"),
  },
  {
    id: "sell_30",
    title: "クロゼット整理上手",
    desc: "装備を累計30個売却する",
    reward: 250,
    passive: { label: "獲得ゴールド +10% / 移動速度 +8", stats: { goldBonus: 0.1, moveSpeed: 8 } },
    check: (st) => (st.career?.totalSells || 0) >= 30,
    progress: (st) => `${Math.min(30, st.career?.totalSells || 0)} / 30`,
  },
  {
    id: "shop_5",
    title: "お得意様",
    desc: "拠点ショップで装備ボックスを累計5回購入する",
    reward: 300,
    passive: { label: "獲得ゴールド +10% / 回収範囲 +18px", stats: { goldBonus: 0.1, pickupRange: 18 } },
    check: (st) => (st.career?.shopBuys || 0) >= 5,
    progress: (st) => `${Math.min(5, st.career?.shopBuys || 0)} / 5`,
  },
  {
    id: "shop_20",
    title: "VIPロイヤル顧客",
    desc: "拠点ショップで装備ボックスを累計20回購入する",
    reward: 900,
    passive: { label: "獲得ゴールド +15% / 回収範囲 +24px", stats: { goldBonus: 0.15, pickupRange: 24 } },
    check: (st) => (st.career?.shopBuys || 0) >= 20,
    progress: (st) => `${Math.min(20, st.career?.shopBuys || 0)} / 20`,
  },
  {
    id: "rich_5000",
    title: "黄金の資産家",
    desc: "所持ゴールドが 5,000 G 以上に達する",
    reward: 500,
    passive: { label: "獲得ゴールド +12% / 最大HP +25", stats: { goldBonus: 0.12, maxHp: 25 } },
    check: (st) => Math.max(st.gold || 0, st.career?.maxGoldHeld || 0) >= 5000,
    progress: (st) => `${Math.min(5000, Math.max(st.gold || 0, st.career?.maxGoldHeld || 0)).toLocaleString()} / 5,000 G`,
  },
];

export function isAchievementUnlocked(ach, state) {
  if (!ach || !state) return false;
  return Boolean(ach.check(state) || (state.claimedAchievements || []).includes(ach.id));
}

export function getActiveAchievementPassives(state) {
  if (!state) return [];
  const disabled = new Set(state.disabledAchievementPassives || []);
  return ACHIEVEMENTS.filter((ach) => ach.passive && isAchievementUnlocked(ach, state) && !disabled.has(ach.id));
}

const STAT_META = {
  maxHp: { label: "最大HP", fmt: (v) => `${Math.round(v)}` },
  atk: { label: "攻撃力", fmt: (v) => `${Math.round(v)}` },
  def: { label: "防御力", fmt: (v) => `${Math.round(v)}` },
  moveSpeed: { label: "移動速度", fmt: (v) => `${Math.round(v)}` },
  attackSpeed: { label: "攻撃速度", fmt: (v) => `+${Math.round(v * 100)}%` },
  critRate: { label: "クリ率", fmt: (v) => `${Math.round(v * 100)}%` },
  dodge: { label: "回避率", fmt: (v) => `${Math.round(v * 100)}%` },
  pickupRange: { label: "回収範囲", fmt: (v) => `${Math.round(v)}px` },
};

export class GameUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.filterSlot = "all";
    this.filterSeries = "all";
    this.sortBy = "rarity";
    this.selectedItemId = null;
    this.previewPose = "idle"; // idle | walk | attack | hurt
    this.previewFacing = 1;
    this.codexTab = "elements";
    this.achFilter = "all"; // all | unlocked | locked | claimable
    this._choiceTriggers = [];
    this._lastResultPayload = null;
    this._nextStageIndex = null;
    this._lastShopResult = null;
    this._gachaTimers = [];
    this._gachaState = null; // { phase: "playing" | "revealed", box, result, state }

    // DOM参照
    this.campScreen = document.getElementById("camp-screen");
    this.battleHud = document.getElementById("battle-hud");
    this.levelupModal = document.getElementById("levelup-modal");
    this.elementModal = document.getElementById("element-modal");
    this.resultModal = document.getElementById("result-modal");
    this.pauseModal = document.getElementById("pause-modal");
    this.retreatModal = document.getElementById("retreat-modal");
    this.codexModal = document.getElementById("codex-modal");
    this.settingsModal = document.getElementById("settings-modal");
    this.shopModal = document.getElementById("shop-modal");
    this.elSettingsSaveText = document.getElementById("settings-save-text");
    this.elSettingsStatus = document.getElementById("settings-status");
    this.elImportFileInput = document.getElementById("input-import-file");
    this.elSettingsBgmVol = document.getElementById("range-settings-bgm-vol");
    this.elSettingsBgmVolVal = document.getElementById("val-settings-bgm-vol");
    this.elSettingsSeVol = document.getElementById("range-settings-se-vol");
    this.elSettingsSeVolVal = document.getElementById("val-settings-se-vol");
    this.elSettingsVersionTag = document.getElementById("settings-version-tag");
    this.elPauseBgmVol = document.getElementById("range-pause-bgm-vol");
    this.elPauseBgmVolVal = document.getElementById("val-pause-bgm-vol");
    this.elPauseSeVol = document.getElementById("range-pause-se-vol");
    this.elPauseSeVolVal = document.getElementById("val-pause-se-vol");
    this.elShopBtn = document.getElementById("btn-open-shop");
    this.elShopGold = document.getElementById("shop-gold");
    this.elShopSubtitle = document.getElementById("shop-subtitle");
    this.elShopBoxList = document.getElementById("shop-box-list");
    this.elShopResultArea = document.getElementById("shop-result-area");
    this.shopGachaOverlay = document.getElementById("shop-gacha-overlay");
    this.elGachaStage = document.getElementById("shop-gacha-stage");
    this.elGachaSparks = document.getElementById("gacha-sparks");
    this.elGachaBoxPhase = document.getElementById("gacha-box-phase");
    this.elGachaBoxIcon = document.getElementById("gacha-box-icon");
    this.elGachaBoxLabel = document.getElementById("gacha-box-label");
    this.elGachaRevealPhase = document.getElementById("gacha-reveal-phase");
    this.elGachaSkipBtn = document.getElementById("btn-gacha-skip");

    this.previewCanvas = document.getElementById("preview-canvas");
    this.previewCtx = this.previewCanvas.getContext("2d");

    this.elCampGold = document.getElementById("camp-gold");
    this.elCampThreads = document.getElementById("camp-threads");
    this.elHairPicker = document.getElementById("hair-picker");
    this.elPresetBar = document.getElementById("preset-bar");
    this.elCodexBadge = document.getElementById("codex-badge");
    this.elCodexBody = document.getElementById("codex-body");
    this.elPauseStats = document.getElementById("pause-stats");
    this.elPauseElements = document.getElementById("pause-elements");
    this.elEquippedSlots = document.getElementById("equipped-slots");
    this.elCampStats = document.getElementById("camp-stats");
    this.elWeaponInfo = document.getElementById("camp-weapon-info");
    this.elCampSetBonuses = document.getElementById("camp-set-bonuses");
    this.elInvCount = document.getElementById("inv-count");
    this.elInvList = document.getElementById("inventory-list");
    this.elItemDetail = document.getElementById("item-detail");
    this.elStageSelect = document.getElementById("stage-select");
    this.elHardToggleBtn = document.getElementById("btn-toggle-hard");
    this.elStageDesc = document.getElementById("stage-desc");
    this.elDebugBtn = document.getElementById("btn-debug-wardrobe");
    this.elDebugBar = document.getElementById("debug-wardrobe-bar");
    this.elDebugSeriesSelect = document.getElementById("debug-series-select");
    this.elBulkSellGroup = document.getElementById("bulk-sell-group");
    this.elBulkSellRarity = document.getElementById("bulk-sell-rarity");
    this.elBulkSellBtn = document.getElementById("btn-bulk-sell");
    this.elInvSeriesFilter = document.getElementById("inv-series-filter");
    this.elInvSortSelect = document.getElementById("inv-sort-select");
    this.elSortieBtn = document.getElementById("btn-sortie");
    this.elLayeredCountBadge = document.getElementById("layered-count-badge");
    this.elGlobalToastContainer = document.getElementById("global-toast-container");
    this.debugActive = false;
    this.codexPaletteChoices = {}; // entry.key -> selected paletteIndex for layered preview/apply

    if (this.elInvSeriesFilter) {
      for (const s of EQUIPMENT_SERIES) {
        const opt = document.createElement("option");
        opt.value = s.id;
        opt.textContent = s.name;
        this.elInvSeriesFilter.appendChild(opt);
      }
    }

    // HUD
    this.elHudDebugBadge = document.getElementById("hud-debug-badge");
    this.elDashBtn = document.getElementById("btn-dash");
    this.elDashBtnLabel = document.getElementById("dash-btn-label");
    this.elDashBtnCd = document.getElementById("dash-btn-cd");
    this.elHudLevel = document.getElementById("hud-level");
    this.elHudHpBar = document.getElementById("hud-hp-bar");
    this.elHudHpText = document.getElementById("hud-hp-text");
    this.elHudExpBar = document.getElementById("hud-exp-bar");
    this.elHudExpText = document.getElementById("hud-exp-text");
    this.elHudElemBar = document.getElementById("hud-elem-bar");
    this.elHudElemText = document.getElementById("hud-elem-text");
    this.elHudElements = document.getElementById("hud-elements");
    this.elHudStageName = document.getElementById("hud-stage-name");
    this.elHudTimer = document.getElementById("hud-timer");
    this.elHudKills = document.getElementById("hud-kills");
    this.elHudGold = document.getElementById("hud-gold");
    this.elHudChests = document.getElementById("hud-chests");
    this.elHudThreads = document.getElementById("hud-threads");
    this.elBossWrap = document.getElementById("boss-bar-wrap");
    this.elBossName = document.getElementById("boss-name");
    this.elBossHpBar = document.getElementById("boss-hp-bar");
    this.elToastContainer = document.getElementById("battle-toast-container");

    // モーダル
    this.elLevelupChoices = document.getElementById("levelup-choices");
    this.elElementChoices = document.getElementById("element-choices");
    this.elBtnRerollLevelup = document.getElementById("btn-reroll-levelup");
    this.elBtnRerollElement = document.getElementById("btn-reroll-element");
    this._choiceRerollTrigger = null;
    this.elResultTitle = document.getElementById("result-title");
    this.elResultSubtitle = document.getElementById("result-subtitle");
    this.elResultUnlockBanner = document.getElementById("result-unlock-banner");
    this.elResultSummary = document.getElementById("result-summary");
    this.elResultReportSection = document.getElementById("result-report-section");
    this.elResultReportMeta = document.getElementById("result-report-meta");
    this.elResultReportBars = document.getElementById("result-report-bars");
    this.elResultLootList = document.getElementById("result-loot-list");
    this.elResultNextBtn = document.getElementById("btn-result-next");

    // 汎用確認モーダル
    this.confirmModal = document.getElementById("confirm-modal");
    this.elConfirmTitle = document.getElementById("confirm-modal-title");
    this.elConfirmMessage = document.getElementById("confirm-modal-message");
    this.elConfirmNote = document.getElementById("confirm-modal-note");
    this.elConfirmCancel = document.getElementById("btn-confirm-cancel");
    this.elConfirmOk = document.getElementById("btn-confirm-ok");
    this._confirmCallback = null;

    this.bindEvents();
  }

  bindEvents() {
    // プレビューモーション切替（待機 → 歩行 → 攻撃 → 被弾）
    const btnPose = document.getElementById("btn-preview-pose");
    const poseOrder = ["idle", "walk", "attack", "hurt"];
    const poseLabels = { idle: "待機", walk: "歩行", attack: "攻撃", hurt: "被弾" };
    btnPose.addEventListener("click", () => {
      const nextIdx = (poseOrder.indexOf(this.previewPose) + 1) % poseOrder.length;
      this.previewPose = poseOrder[nextIdx];
      btnPose.textContent = `モーション: ${poseLabels[this.previewPose]}`;
    });

    document.getElementById("btn-preview-flip").addEventListener("click", () => {
      this.previewFacing *= -1;
    });

    // おまかせコーデ（ランダム着せ替え）
    document.getElementById("btn-random-coord")?.addEventListener("click", () => {
      this.cb.onRandomCoord?.();
    });

    // 重ね着設定ボタン（装備図鑑タブを直接開く）
    document.getElementById("btn-open-layered")?.addEventListener("click", () => {
      this.cb.onOpenCodex("items");
    });

    // 部位フィルタ＆シリーズフィルタ＆並び替え
    document.getElementById("slot-filter").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      this.filterSlot = btn.dataset.slot;
      document.querySelectorAll("#slot-filter .filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      this.cb.onRefreshCamp();
    });
    this.elInvSeriesFilter?.addEventListener("change", () => {
      this.filterSeries = this.elInvSeriesFilter.value || "all";
      this.cb.onRefreshCamp();
    });
    this.elInvSortSelect?.addEventListener("change", () => {
      this.sortBy = this.elInvSortSelect.value || "rarity";
      this.cb.onRefreshCamp();
    });

    // ステージ選択＆ハードモード切替
    this.elStageSelect.addEventListener("change", () => {
      this.updateStageDesc();
      this.cb.onSelectStage?.(Number(this.elStageSelect.value) || 0);
    });
    this.elHardToggleBtn?.addEventListener("click", () => {
      this.cb.onToggleHardMode?.();
    });

    // 回避ステップボタン（モバイル／クリック向け）
    this.elDashBtn?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onTriggerDash?.();
    });

    // 出撃
    document.getElementById("btn-sortie").addEventListener("click", () => {
      const idx = Number(this.elStageSelect.value) || 0;
      this.cb.onStartBattle(idx);
    });

    // サウンドミュート＆BGM（バトルHUD・設定モーダル・一時停止モーダル）
    document.getElementById("btn-mute-battle")?.addEventListener("click", () => this.cb.onToggleMute());
    document.getElementById("btn-settings-mute")?.addEventListener("click", () => this.cb.onToggleMute());
    document.getElementById("btn-settings-bgm")?.addEventListener("click", () => this.cb.onToggleBgm());
    document.getElementById("btn-pause-mute")?.addEventListener("click", () => this.cb.onToggleMute());
    document.getElementById("btn-pause-bgm")?.addEventListener("click", () => this.cb.onToggleBgm());
    document.getElementById("btn-settings-reach")?.addEventListener("click", () => this.cb.onToggleReachCircle?.());
    document.getElementById("btn-pause-reach")?.addEventListener("click", () => this.cb.onToggleReachCircle?.());

    const bindVolSlider = (el, onInput, onChange) => {
      el?.addEventListener("input", (e) => {
        const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        onInput(pct);
      });
      if (onChange) {
        el?.addEventListener("change", (e) => {
          const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
          onChange(pct);
        });
      }
    };
    bindVolSlider(this.elSettingsBgmVol, (pct) => this.cb.onChangeBgmVolume?.(pct / 100));
    bindVolSlider(this.elPauseBgmVol, (pct) => this.cb.onChangeBgmVolume?.(pct / 100));
    bindVolSlider(
      this.elSettingsSeVol,
      (pct) => this.cb.onChangeSeVolume?.(pct / 100, false),
      (pct) => this.cb.onChangeSeVolume?.(pct / 100, true)
    );
    bindVolSlider(
      this.elPauseSeVol,
      (pct) => this.cb.onChangeSeVolume?.(pct / 100, false),
      (pct) => this.cb.onChangeSeVolume?.(pct / 100, true)
    );

    // 設定モーダル
    document.getElementById("btn-open-settings")?.addEventListener("click", () => {
      this.cb.onOpenSettings?.();
    });
    document.getElementById("btn-close-settings")?.addEventListener("click", () => {
      this.closeSettingsModal();
    });
    this.settingsModal?.addEventListener("click", (e) => {
      if (e.target === this.settingsModal) {
        this.closeSettingsModal();
      }
    });
    document.getElementById("btn-back-to-title")?.addEventListener("click", () => {
      this.closeSettingsModal();
      this.cb.onBackToTitle?.();
    });

    // 拠点ショップモーダル
    this.elShopBtn?.addEventListener("click", () => {
      this.cb.onOpenShop?.();
    });
    document.getElementById("btn-close-shop")?.addEventListener("click", () => {
      this.closeShopModal();
    });
    this.shopModal?.addEventListener("click", (e) => {
      if (e.target === this.shopModal) {
        this.closeShopModal();
      }
    });

    // ショップ開封演出スキップ・閉じる
    this.elGachaSkipBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.skipShopGacha();
    });
    this.elGachaRevealPhase?.addEventListener("click", (e) => {
      e.stopPropagation();
    });
    this.shopGachaOverlay?.addEventListener("click", (e) => {
      if (!this._gachaState) return;
      if (this._gachaState.phase === "playing") {
        this.skipShopGacha();
      } else if (e.target === this.shopGachaOverlay) {
        this.closeShopGacha();
      }
    });

    // セーブデータのエクスポート／インポート
    document.getElementById("btn-export-file")?.addEventListener("click", () => {
      const json = this.cb.onExportSaveJson?.();
      if (!json) return;
      if (this.elSettingsSaveText) this.elSettingsSaveText.value = json;
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `clozet_maiden_save_${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.setSettingsStatus("セーブデータをJSONファイルとして保存しました。", "success");
    });

    document.getElementById("btn-export-copy")?.addEventListener("click", async () => {
      const json = this.cb.onExportSaveJson?.();
      if (!json) return;
      if (this.elSettingsSaveText) this.elSettingsSaveText.value = json;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(json);
        } else if (this.elSettingsSaveText) {
          this.elSettingsSaveText.focus();
          this.elSettingsSaveText.select();
          document.execCommand("copy");
        }
        this.setSettingsStatus("セーブデータをクリップボードにコピーしました。", "success");
      } catch {
        if (this.elSettingsSaveText) {
          this.elSettingsSaveText.focus();
          this.elSettingsSaveText.select();
        }
        this.setSettingsStatus("自動コピーに失敗しました。下のテキスト欄から手動でコピーしてください。", "info");
      }
    });

    document.getElementById("btn-import-file")?.addEventListener("click", () => {
      if (!this.elImportFileInput) return;
      this.elImportFileInput.value = "";
      this.elImportFileInput.click();
    });

    this.elImportFileInput?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        if (this.elSettingsSaveText) this.elSettingsSaveText.value = text;
        this.runImportFromText(text);
      };
      reader.onerror = () => {
        this.setSettingsStatus("ファイルの読み込みに失敗しました。", "error");
      };
      reader.readAsText(file, "utf-8");
    });

    document.getElementById("btn-import-text")?.addEventListener("click", () => {
      const text = this.elSettingsSaveText?.value || "";
      this.runImportFromText(text);
    });

    // 図鑑＆実績モーダル
    document.getElementById("btn-open-codex")?.addEventListener("click", () => this.cb.onOpenCodex());
    document.getElementById("btn-close-codex")?.addEventListener("click", () => {
      this.closeCodexModal();
    });
    this.codexModal?.addEventListener("click", (e) => {
      if (e.target === this.codexModal) {
        this.closeCodexModal();
      }
    });
    document.querySelectorAll("[data-codex-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.setCodexTab(btn.dataset.codexTab);
        this.cb.onRenderCodex();
      });
    });

    // バトル一時停止
    document.getElementById("btn-pause-battle")?.addEventListener("click", () => this.cb.onTogglePause());
    document.getElementById("btn-pause-resume")?.addEventListener("click", () => this.cb.onTogglePause());
    document.getElementById("btn-pause-retreat")?.addEventListener("click", () => this.cb.onRetreatBattle());

    // 汎用確認モーダル
    this.elConfirmCancel?.addEventListener("click", () => {
      this.closeConfirmModal();
    });
    this.confirmModal?.addEventListener("click", (e) => {
      if (e.target === this.confirmModal) {
        this.closeConfirmModal();
      }
    });
    this.elConfirmOk?.addEventListener("click", () => {
      const fn = this._confirmCallback;
      this.closeConfirmModal();
      fn?.();
    });

    // セーブ初期化
    document.getElementById("btn-reset-save").addEventListener("click", () => {
      this.openConfirmModal({
        title: "⚠️ セーブデータ初期化",
        message: "セーブデータを初期化して最初から始めますか？",
        note: "所持ゴールド・装備・図鑑・実績がすべて削除されます。",
        confirmLabel: "初期化する",
        danger: true,
        onConfirm: () => this.cb.onResetSave(),
      });
    });

    // 不要装備の一括売却
    document.getElementById("btn-bulk-sell")?.addEventListener("click", () => {
      const maxRarity = this.elBulkSellRarity?.value || "uncommon";
      this.cb.onBulkSell(maxRarity);
    });

    // デバッグモード（全衣装試着）
    this.elDebugBtn?.addEventListener("click", () => {
      this.cb.onToggleDebugMode?.();
    });
    document.getElementById("btn-debug-apply-series")?.addEventListener("click", () => {
      const seriesId = this.elDebugSeriesSelect?.value;
      if (seriesId) this.cb.onDebugApplySeries?.(seriesId, false);
    });
    this.elDebugSeriesSelect?.addEventListener("change", () => {
      const seriesId = this.elDebugSeriesSelect?.value;
      if (seriesId) this.cb.onDebugApplySeries?.(seriesId, false);
    });
    document.getElementById("btn-debug-cycle-color")?.addEventListener("click", () => {
      const seriesId = this.elDebugSeriesSelect?.value;
      if (seriesId) this.cb.onDebugApplySeries?.(seriesId, true);
    });
    document.getElementById("btn-debug-unequip-all")?.addEventListener("click", () => {
      this.cb.onDebugUnequipAll?.();
    });

    // バトルから帰還
    document.getElementById("btn-retreat").addEventListener("click", () => {
      if (this.cb.onRequestRetreat) {
        this.cb.onRequestRetreat();
      } else {
        this.openRetreatModal();
      }
    });
    document.getElementById("btn-retreat-cancel")?.addEventListener("click", () => {
      if (this.cb.onCancelRetreat) {
        this.cb.onCancelRetreat();
      } else {
        this.closeRetreatModal();
      }
    });
    document.getElementById("btn-retreat-confirm")?.addEventListener("click", () => {
      this.closeRetreatModal();
      this.cb.onRetreatBattle();
    });
    this.retreatModal?.addEventListener("click", (e) => {
      if (e.target === this.retreatModal) {
        if (this.cb.onCancelRetreat) {
          this.cb.onCancelRetreat();
        } else {
          this.closeRetreatModal();
        }
      }
    });

    // リザルトボタン
    document.getElementById("btn-result-camp").addEventListener("click", () => this.cb.onReturnCamp());
    document.getElementById("btn-result-retry").addEventListener("click", () => this.cb.onRetryBattle());
    this.elResultNextBtn?.addEventListener("click", () => {
      if (this._nextStageIndex !== null) {
        this.cb.onNextStage?.(this._nextStageIndex);
      }
    });
  }

  setBattleDebugMode(active) {
    this.elHudDebugBadge?.classList.toggle("hidden", !active);
  }

  showGlobalToast(message, type = "info") {
    if (!this.elGlobalToastContainer) return;
    const el = document.createElement("div");
    el.className = `global-toast is-${type}`;
    el.textContent = message;
    this.elGlobalToastContainer.appendChild(el);
    setTimeout(() => el.remove(), type === "error" ? 4200 : 2500);
  }

  setCodexTab(tabName) {
    this.codexTab = tabName;
    document.querySelectorAll("[data-codex-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.codexTab === tabName);
    });
  }

  setMuteUI(muted) {
    const battleBtn = document.getElementById("btn-mute-battle");
    if (battleBtn) battleBtn.textContent = muted ? "🔇" : "🔊";
    for (const id of ["btn-settings-mute", "btn-pause-mute"]) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.textContent = muted ? "🔇 OFF" : "🔊 ON";
        btn.classList.toggle("primary", !muted);
      }
    }
  }

  setBgmUI(enabled) {
    for (const id of ["btn-settings-bgm", "btn-pause-bgm"]) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.textContent = enabled ? "🎵 BGM ON" : "🎵 BGM OFF";
        btn.classList.toggle("primary", enabled);
      }
    }
  }

  setReachCircleUI(enabled) {
    const settingsBtn = document.getElementById("btn-settings-reach");
    if (settingsBtn) {
      settingsBtn.textContent = enabled ? "🎯 表示 ON" : "🎯 表示 OFF";
      settingsBtn.classList.toggle("primary", enabled);
    }
    const pauseBtn = document.getElementById("btn-pause-reach");
    if (pauseBtn) {
      pauseBtn.textContent = enabled ? "🎯 リーチ ON" : "🎯 リーチ OFF";
      pauseBtn.classList.toggle("primary", enabled);
    }
  }

  setVolumeUI(bgmVolume, seVolume) {
    const bgmPct = Math.round(Math.max(0, Math.min(1, Number(bgmVolume ?? 1))) * 100);
    const sePct = Math.round(Math.max(0, Math.min(1, Number(seVolume ?? 1))) * 100);
    for (const el of [this.elSettingsBgmVol, this.elPauseBgmVol]) {
      if (el) el.value = String(bgmPct);
    }
    for (const el of [this.elSettingsBgmVolVal, this.elPauseBgmVolVal]) {
      if (el) el.textContent = `${bgmPct}%`;
    }
    for (const el of [this.elSettingsSeVol, this.elPauseSeVol]) {
      if (el) el.value = String(sePct);
    }
    for (const el of [this.elSettingsSeVolVal, this.elPauseSeVolVal]) {
      if (el) el.textContent = `${sePct}%`;
    }
  }

  setAppVersion(version) {
    if (this.elSettingsVersionTag) {
      this.elSettingsVersionTag.textContent = `CLOZET MAIDEN ${version}`;
    }
  }

  isConfirmModalOpen() {
    return Boolean(this.confirmModal && !this.confirmModal.classList.contains("hidden"));
  }

  openConfirmModal({
    title = "確認",
    message = "",
    note = "",
    confirmLabel = "実行する",
    cancelLabel = "キャンセル",
    danger = false,
    onConfirm = null,
  } = {}) {
    if (!this.confirmModal) {
      onConfirm?.();
      return;
    }
    if (this.elConfirmTitle) this.elConfirmTitle.textContent = title;
    if (this.elConfirmMessage) this.elConfirmMessage.textContent = message;
    if (this.elConfirmNote) {
      if (note) {
        this.elConfirmNote.textContent = note;
        this.elConfirmNote.classList.remove("hidden");
      } else {
        this.elConfirmNote.textContent = "";
        this.elConfirmNote.classList.add("hidden");
      }
    }
    if (this.elConfirmCancel) this.elConfirmCancel.textContent = cancelLabel;
    if (this.elConfirmOk) {
      this.elConfirmOk.textContent = confirmLabel;
      this.elConfirmOk.classList.toggle("danger", Boolean(danger));
      this.elConfirmOk.classList.toggle("primary", !danger);
    }
    this._confirmCallback = onConfirm;
    this.confirmModal.classList.remove("hidden");
  }

  closeConfirmModal() {
    this._confirmCallback = null;
    this.confirmModal?.classList.add("hidden");
  }

  openSettingsModal(exportJson) {
    if (!this.settingsModal) return;
    if (this.elSettingsSaveText && typeof exportJson === "string") {
      this.elSettingsSaveText.value = exportJson;
    }
    this.setSettingsStatus("", "");
    this.settingsModal.classList.remove("hidden");
  }

  closeSettingsModal() {
    this.settingsModal?.classList.add("hidden");
  }

  isSettingsModalOpen() {
    return Boolean(this.settingsModal && !this.settingsModal.classList.contains("hidden"));
  }

  closeShopModal() {
    this.closeShopGacha();
    this.shopModal?.classList.add("hidden");
  }

  isShopModalOpen() {
    return Boolean(this.shopModal && !this.shopModal.classList.contains("hidden"));
  }

  isShopGachaOpen() {
    return Boolean(this.shopGachaOverlay && !this.shopGachaOverlay.classList.contains("hidden"));
  }

  isShopGachaPlaying() {
    return Boolean(this.isShopGachaOpen() && this._gachaState?.phase === "playing");
  }

  clearShopGachaTimers() {
    for (const id of this._gachaTimers) clearTimeout(id);
    this._gachaTimers = [];
  }

  playShopGachaReveal(state, box, result, onRevealSound) {
    if (!this.shopGachaOverlay || !this.elGachaStage || !result?.item) return;
    this.clearShopGachaTimers();

    const rar = RARITIES[result.item.rarity] || RARITIES.common;
    this._gachaState = { phase: "playing", box, result, state, onRevealSound };

    this.elGachaStage.style.setProperty("--gacha-color", rar.colorHex);
    this.shopGachaOverlay.classList.remove("hidden", "is-revealed");
    this.elGachaStage.classList.remove("is-charging", "is-burst", "is-revealed");
    this.elGachaBoxPhase?.classList.remove("hidden");
    this.elGachaRevealPhase?.classList.add("hidden");
    this.elGachaSkipBtn?.classList.remove("hidden");

    if (this.elGachaBoxIcon) this.elGachaBoxIcon.textContent = box?.icon || "🎁";
    if (this.elGachaBoxLabel) this.elGachaBoxLabel.textContent = `${box?.name || "装備ボックス"} を開封中...`;

    // パーティクル生成
    if (this.elGachaSparks) {
      const sparkCount = result.item.rarity === "legendary" ? 20 : result.item.rarity === "epic" ? 16 : 12;
      let html = "";
      for (let i = 0; i < sparkCount; i++) {
        const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const dist = 90 + Math.random() * 95;
        const sx = Math.round(Math.cos(ang) * dist);
        const sy = Math.round(Math.sin(ang) * dist);
        html += `<span class="gacha-spark" style="--sx:${sx}px;--sy:${sy}px;"></span>`;
      }
      this.elGachaSparks.innerHTML = html;
    }

    // CSSアニメーションを確実に先頭から再生させる
    void this.elGachaStage.offsetWidth;
    this.elGachaStage.classList.add("is-charging");

    const burstTimer = setTimeout(() => {
      if (!this._gachaState || this._gachaState.phase !== "playing") return;
      this.elGachaStage.classList.add("is-burst");
      this._gachaState.onRevealSound?.(result.item.rarity);
    }, 900);

    const revealTimer = setTimeout(() => {
      this.finishShopGachaReveal(false);
    }, 1180);

    this._gachaTimers.push(burstTimer, revealTimer);
  }

  skipShopGacha() {
    if (!this._gachaState || this._gachaState.phase !== "playing") return;
    this.finishShopGachaReveal(true);
  }

  finishShopGachaReveal(wasSkipped = false) {
    if (!this._gachaState || this._gachaState.phase === "revealed") return;
    this.clearShopGachaTimers();
    this._gachaState.phase = "revealed";
    if (wasSkipped) {
      this._gachaState.onRevealSound?.(this._gachaState.result.item.rarity);
    }
    this.shopGachaOverlay?.classList.add("is-revealed");
    this.elGachaStage?.classList.remove("is-charging");
    this.elGachaStage?.classList.add("is-revealed");
    this.elGachaBoxPhase?.classList.add("hidden");
    this.elGachaSkipBtn?.classList.add("hidden");
    this.elGachaRevealPhase?.classList.remove("hidden");
    this.renderShopGachaRevealCard(this._gachaState.state);
  }

  renderShopGachaRevealCard(state) {
    if (!this._gachaState || !this.elGachaRevealPhase) return;
    this._gachaState.state = state;
    const { box, result } = this._gachaState;
    const liveItem = (state.inventory || []).find((i) => i.id === result.item.id);
    const item = liveItem || result.item;
    const isSold = !liveItem;
    const isEquipped = Boolean(liveItem && state.equipped?.[liveItem.slot] === liveItem.id);
    const rar = RARITIES[item.rarity] || RARITIES.common;
    const eff = getEffectiveItemStats(item);
    const statLine =
      item.slot === "weapon"
        ? `${WEAPON_TYPES[item.weaponType]?.name || ""} / 攻撃力 ${eff.atk} / クリ率 ${Math.round((eff.critRate || 0) * 100)}%`
        : Object.entries(eff)
            .map(([k, v]) => `${STAT_META[k]?.label || k} ${STAT_META[k]?.fmt(v) || v}`)
            .join(" / ");
    const opsHtml =
      item.randomOps && item.randomOps.length > 0
        ? `<div class="gacha-reveal-ops">${item.randomOps.map((op) => `<div>✦ ${formatRandomOp(op)}</div>`).join("")}</div>`
        : "";
    const iconUrl = getItemIconDataUrl(item);
    const sellPrice = getSellPrice(item);
    const canBuyAgain = Boolean(box && state.gold >= box.price);

    this.elGachaRevealPhase.innerHTML = `
      <div class="gacha-reveal-badges">
        <span class="gacha-rarity-pill">${SLOT_LABELS[item.slot]} / ${rar.label} (${rar.jp})</span>
        ${result.isNew ? `<span class="gacha-new-pill">✨ NEW 図鑑登録！</span>` : ""}
      </div>
      ${iconUrl ? `<div class="gacha-reveal-thumb"><img src="${iconUrl}" alt="${item.name}" /></div>` : ""}
      <h3 class="gacha-reveal-name text-${item.rarity}">${item.locked ? "🔒 " : ""}${item.name}</h3>
      <div class="gacha-reveal-stats">${statLine}</div>
      ${opsHtml}
      <div class="gacha-reveal-actions">
        ${
          isSold
            ? `<span class="codex-owned-tag">売却済（所持: ${state.gold.toLocaleString()} G）</span>`
            : `
              <button class="pixel-btn small ${isEquipped ? "" : "primary"}" id="btn-gacha-equip" ${isEquipped ? "disabled" : ""}>${isEquipped ? "装備中" : "👗 装備する"}</button>
              <button class="pixel-btn small" id="btn-gacha-lock">${item.locked ? "🔓 解除" : "🔒 ロック"}</button>
              <button class="pixel-btn small danger" id="btn-gacha-sell" ${isEquipped || item.locked ? "disabled" : ""}>🪙 売却 +${sellPrice}G</button>
            `
        }
      </div>
      <div class="gacha-reveal-footer">
        ${
          box
            ? `<button class="pixel-btn small ${canBuyAgain ? "gold" : ""}" id="btn-gacha-again" ${canBuyAgain ? "" : "disabled"}>🔄 もう1回引く（${box.price} G）</button>`
            : ""
        }
        <button class="pixel-btn small" id="btn-gacha-close">✕ 閉じる（所持 ${state.gold.toLocaleString()} G）</button>
      </div>
    `;

    document.getElementById("btn-gacha-equip")?.addEventListener("click", () => {
      this.cb.onShopEquipItem?.(item.id);
    });
    document.getElementById("btn-gacha-lock")?.addEventListener("click", () => {
      this.cb.onShopToggleLockItem?.(item.id);
    });
    document.getElementById("btn-gacha-sell")?.addEventListener("click", () => {
      this.cb.onShopSellItem?.(item.id);
    });
    document.getElementById("btn-gacha-again")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (box) this.cb.onBuyShopBox?.(box.id);
    });
    document.getElementById("btn-gacha-close")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.closeShopGacha();
    });
  }

  refreshShopGachaResult(state) {
    if (this.isShopGachaOpen() && this._gachaState?.phase === "revealed") {
      this.renderShopGachaRevealCard(state);
    }
  }

  closeShopGacha() {
    this.clearShopGachaTimers();
    this._gachaState = null;
    this.shopGachaOverlay?.classList.add("hidden");
    this.shopGachaOverlay?.classList.remove("is-revealed");
    this.elGachaStage?.classList.remove("is-charging", "is-burst", "is-revealed");
  }

  closeCodexModal() {
    this.codexModal?.classList.add("hidden");
  }

  isCodexModalOpen() {
    return Boolean(this.codexModal && !this.codexModal.classList.contains("hidden"));
  }

  triggerChoiceByIndex(idx) {
    const fn = this._choiceTriggers?.[idx];
    if (typeof fn === "function") fn();
  }

  triggerChoiceReroll() {
    if (typeof this._choiceRerollTrigger === "function") {
      this._choiceRerollTrigger();
    }
  }

  setSettingsStatus(message, type = "info") {
    if (!this.elSettingsStatus) return;
    if (!message) {
      this.elSettingsStatus.textContent = "";
      this.elSettingsStatus.className = "settings-status hidden";
      return;
    }
    this.elSettingsStatus.textContent = message;
    this.elSettingsStatus.className = `settings-status is-${type}`;
  }

  runImportFromText(text) {
    const preview = this.cb.onValidateSaveJson?.(text);
    if (!preview || !preview.ok) {
      this.setSettingsStatus(preview?.error || "セーブデータの検証に失敗しました。", "error");
      return;
    }
    const gold = preview.data.gold.toLocaleString();
    const count = preview.data.inventory.length;
    if (!confirm(`セーブデータを上書きインポートしますか？\n（所持ゴールド: ${gold} G / 装備数: ${count}）`)) {
      return;
    }
    const result = this.cb.onImportSaveJson?.(text);
    if (result?.ok) {
      if (this.elSettingsSaveText && result.exportJson) {
        this.elSettingsSaveText.value = result.exportJson;
      }
      this.setSettingsStatus(`インポートが完了しました！（${gold} G / 装備 ${count} 個）`, "success");
    } else {
      this.setSettingsStatus(result?.error || "インポートに失敗しました。", "error");
    }
  }

  setDebugModeUI(enabled, active, seriesList = []) {
    this.debugActive = Boolean(enabled && active);
    if (this.elDebugBtn) {
      this.elDebugBtn.classList.toggle("hidden", !enabled);
      this.elDebugBtn.classList.toggle("active", this.debugActive);
      this.elDebugBtn.textContent = this.debugActive ? "🧪 デバッグ試着 ON" : "🧪 デバッグ試着";
    }
    if (this.elDebugBar) {
      this.elDebugBar.classList.toggle("hidden", !this.debugActive);
    }
    if (this.elDebugSeriesSelect && seriesList.length > 0 && this.elDebugSeriesSelect.options.length === 0) {
      for (const s of seriesList) {
        const opt = document.createElement("option");
        opt.value = s.id;
        opt.textContent = s.name;
        this.elDebugSeriesSelect.appendChild(opt);
      }
    }
  }

  showScreen(mode) {
    this.campScreen.classList.toggle("hidden", mode !== "CAMP");
    this.battleHud.classList.toggle("hidden", mode === "CAMP");
    this.levelupModal.classList.toggle("hidden", mode !== "LEVELUP");
    this.elementModal.classList.toggle("hidden", mode !== "ELEMENT_UP");
    this.pauseModal.classList.toggle("hidden", mode !== "PAUSED");
    this.retreatModal?.classList.add("hidden");
    this.resultModal.classList.toggle("hidden", mode !== "RESULT");
  }

  openRetreatModal() {
    this.retreatModal?.classList.remove("hidden");
  }

  closeRetreatModal() {
    this.retreatModal?.classList.add("hidden");
  }

  isRetreatModalOpen() {
    return Boolean(this.retreatModal && !this.retreatModal.classList.contains("hidden"));
  }

  // ==================== 拠点（CAMP）描画 ====================
  renderCamp(state, equippedItems, opts = {}) {
    const isDebug = Boolean(opts.debugActive);
    this.debugActive = isDebug;
    this.elCampGold.textContent = state.gold.toLocaleString();
    if (this.elCampThreads) this.elCampThreads.textContent = (state.mirageThreads || 0).toLocaleString();
    this.elInvCount.textContent = state.inventory.length;
    this.elBulkSellGroup?.classList.toggle("hidden", isDebug);
    this.elShopBtn?.classList.toggle("hidden", isDebug);
    if (this.elSortieBtn) {
      this.elSortieBtn.textContent = isDebug ? "🧪 試着バトル出撃（非保存）" : "⚔️ バトルへ出撃！";
      this.elSortieBtn.classList.toggle("is-debug-sortie", isDebug);
    }

    // 実績未受取バッジ
    const claimableCount = ACHIEVEMENTS.filter(
      (a) => a.check(state) && !(state.claimedAchievements || []).includes(a.id)
    ).length;
    this.elCodexBadge?.classList.toggle("hidden", claimableCount === 0);

    // 重ね着適用中カウントバッジ
    const layeredMap = !isDebug && state.layered ? state.layered : {};
    const layeredActiveCount = SLOTS.filter((s) => Boolean(layeredMap[s])).length;
    if (this.elLayeredCountBadge) {
      this.elLayeredCountBadge.textContent = String(layeredActiveCount);
      this.elLayeredCountBadge.classList.toggle("hidden", layeredActiveCount === 0);
    }

    // 0. 髪色＆瞳カラーピッカー
    if (this.elHairPicker) {
      this.elHairPicker.innerHTML = "";
      for (const theme of HAIR_THEMES) {
        const dot = document.createElement("button");
        dot.className = `hair-dot ${(state.hairTheme || "sakura") === theme.id ? "active" : ""}`;
        dot.style.background = `linear-gradient(135deg, ${theme.H} 0%, ${theme.h} 60%, ${theme.E} 100%)`;
        dot.title = `髪色: ${theme.name}`;
        dot.addEventListener("click", () => this.cb.onSelectHairTheme(theme.id));
        this.elHairPicker.appendChild(dot);
      }
    }

    // 0.5 コーデプリセット（1〜3）
    if (this.elPresetBar) {
      this.elPresetBar.innerHTML = "";
      for (let idx = 0; idx < 3; idx++) {
        const hasSaved = Boolean(state.presets?.[idx]);
        const loadBtn = document.createElement("button");
        loadBtn.className = `pixel-btn tiny ${hasSaved && !isDebug ? "" : "disabled"}`;
        loadBtn.disabled = !hasSaved || isDebug;
        loadBtn.textContent = `コーデ${idx + 1}`;
        loadBtn.title = isDebug ? "デバッグ試着中は無効" : hasSaved ? `保存したコーデ${idx + 1}に着替える` : "未保存";
        loadBtn.addEventListener("click", () => this.cb.onLoadPreset(idx));

        const saveBtn = document.createElement("button");
        saveBtn.className = "pixel-btn tiny";
        saveBtn.disabled = isDebug;
        saveBtn.textContent = "💾";
        saveBtn.title = isDebug ? "デバッグ試着中は保存不可" : `現在の装備・髪色をコーデ${idx + 1}に保存`;
        saveBtn.addEventListener("click", () => this.cb.onSavePreset(idx));

        const group = document.createElement("div");
        group.className = "preset-group";
        group.appendChild(loadBtn);
        group.appendChild(saveBtn);
        this.elPresetBar.appendChild(group);
      }
    }

    // 1. ステージ選択肢＆ハードモード切替
    const prevVal = this.elStageSelect.value;
    const clearedSet = new Set(state.clearedStages || []);
    const clearedHardSet = new Set(state.clearedHardStages || []);
    this.elStageSelect.innerHTML = "";
    STAGES.forEach((st, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      const locked = idx > state.unlockedStageIndex;
      const isCleared = clearedSet.has(st.id);
      const isHardCleared = clearedHardSet.has(st.id);
      opt.disabled = locked;
      opt.textContent = locked
        ? `🔒 ${st.name}（前ステージクリアで解放）`
        : `${isCleared ? "★" : ""}${isHardCleared ? "🔥" : ""}${isCleared || isHardCleared ? " " : ""}${st.name}`;
      this.elStageSelect.appendChild(opt);
    });
    if (prevVal !== "" && Number(prevVal) <= state.unlockedStageIndex) {
      this.elStageSelect.value = prevVal;
    } else if (typeof state.lastStageIndex === "number") {
      this.elStageSelect.value = String(Math.max(0, Math.min(state.unlockedStageIndex, state.lastStageIndex)));
    }
    const hardUnlocked = isDebug || (state.clearedStages?.length || 0) >= 1;
    const diff = hardUnlocked ? normalizeDifficulty(state.difficulty ?? state.hardMode) : "normal";
    this._lastDifficulty = diff;
    this._lastHardMode = diff === "hard";
    if (this.elHardToggleBtn) {
      this.elHardToggleBtn.classList.toggle("hidden", !hardUnlocked);
      this.elHardToggleBtn.textContent =
        diff === "hard" ? "🔥 ハード ON" : diff === "endless" ? "∞ エンドレス" : "難易度: 通常";
      this.elHardToggleBtn.classList.toggle("danger", diff === "hard");
      this.elHardToggleBtn.classList.toggle("endless", diff === "endless");
    }
    this.updateStageDesc(diff);

    // 2. 装備中スロット6部位
    this.elEquippedSlots.innerHTML = "";
    const visualMap = opts.visualItems || equippedItems;
    for (const slot of SLOTS) {
      const item = equippedItems[slot];
      const layeredSetting = !isDebug ? state.layered?.[slot] : null;
      const visualItem = visualMap[slot];
      const card = document.createElement("div");
      card.className = `equip-slot-card ${item ? `rarity-${item.rarity}` : ""} ${layeredSetting ? "has-layered" : ""}`;
      const lvText = item && item.level > 0 ? ` +${item.level}` : "";
      let layeredHtml = "";
      if (layeredSetting === "__hide__") {
        layeredHtml = `<span class="equip-slot-layered">✨ 見た目: 非表示（インナー）</span>`;
      } else if (layeredSetting && visualItem) {
        const dyeBadge =
          typeof layeredSetting === "object" && layeredSetting.dyedHex
            ? `<span class="layered-dye-badge" style="background:${layeredSetting.dyedHex}" title="染色中"></span>`
            : "";
        layeredHtml = `<span class="equip-slot-layered">✨ 見た目: ${dyeBadge}${visualItem.name}</span>`;
      }
      card.innerHTML = `
        <span class="equip-slot-label">${SLOT_LABELS[slot]}</span>
        <span class="equip-slot-name ${item ? `text-${item.rarity}` : ""}">
          ${item ? `${item.name}${lvText}` : "なし"}
        </span>
        ${layeredHtml}
      `;
      card.addEventListener("click", () => {
        if (item) {
          this.selectedItemId = item.id;
          this.renderCamp(state, equippedItems, opts);
        }
      });
      this.elEquippedSlots.appendChild(card);
    }

    // 3. 合算ステータス＆武器特徴（シリーズセット効果＋有効な実績パッシブ込み）
    const activePassives = getActiveAchievementPassives(state);
    const stats = calculateEquipmentStats(equippedItems, activePassives);
    this.elCampStats.innerHTML = `
      <div class="stat-row"><span>最大HP</span><span class="stat-val">${stats.maxHp}</span></div>
      <div class="stat-row"><span>攻撃力</span><span class="stat-val">${stats.atk}</span></div>
      <div class="stat-row"><span>防御力</span><span class="stat-val">${stats.def}</span></div>
      <div class="stat-row"><span>移動速度</span><span class="stat-val">${stats.moveSpeed}</span></div>
      <div class="stat-row"><span>クリ率</span><span class="stat-val">${Math.round(stats.critRate * 100)}%</span></div>
      <div class="stat-row"><span>回避率</span><span class="stat-val">${Math.round(stats.dodge * 100)}%</span></div>
      <div class="stat-row"><span>攻撃間隔</span><span class="stat-val">${stats.attackInterval}s</span></div>
      <div class="stat-row"><span>リーチ</span><span class="stat-val">${stats.reach}px</span></div>
    `;

    const wt = stats.weaponType;
    const wFx = getWeaponUniqueEffect(equippedItems.weapon);
    this.elWeaponInfo.innerHTML = `
      <strong>武器タイプ: ${wt.name}</strong>（リーチ ${stats.reach}px / 間隔 ${stats.attackInterval}s）<br/>
      ${wt.desc}${wFx ? `<br/><span style="color:#fde047;">✦ 固有効果: ${wFx.icon} ${wFx.name} — ${wFx.desc}</span>` : ""}
    `;

    // 3.5 発動中のシリーズセット効果＆実績パッシブ
    if (this.elCampSetBonuses) {
      const activeSeries = stats.activeSeries || [];
      const rowsHtml = [];
      for (const { series, count, totalParts, unlockedBonuses, fullSetBonus } of activeSeries) {
        rowsHtml.push(`
          <div class="set-bonus-row">
            <div class="set-bonus-title">✨ ${series.name}（${count}/${totalParts}）</div>
            ${unlockedBonuses
              .map((b) => `<div class="set-bonus-effect">[${b.count}部位] ${b.label}</div>`)
              .join("")}
            ${
              fullSetBonus
                ? `<div class="set-bonus-effect is-fullset">[FULL] ${fullSetBonus.icon} ${fullSetBonus.name}: ${fullSetBonus.desc}</div>`
                : ""
            }
          </div>
        `);
      }
      if (activePassives.length > 0) {
        rowsHtml.push(`
          <div class="set-bonus-row is-ach-passive">
            <div class="set-bonus-title">🏆 実績パッシブ（${activePassives.length}個有効）</div>
            <div class="set-bonus-effect">${activePassives.map((a) => a.passive.label).join(" / ")}</div>
          </div>
        `);
      }
      if (rowsHtml.length === 0) {
        this.elCampSetBonuses.classList.add("hidden");
        this.elCampSetBonuses.innerHTML = "";
      } else {
        this.elCampSetBonuses.classList.remove("hidden");
        this.elCampSetBonuses.innerHTML = rowsHtml.join("");
      }
    }

    // 4. インベントリ一覧
    const equippedIdSet = new Set(Object.values(state.equipped));
    const order = ["legendary", "epic", "rare", "uncommon", "common"];
    const indexMap = new Map(state.inventory.map((it, idx) => [it.id, idx]));
    const filtered = state.inventory
      .filter((it) => {
        if (this.filterSlot !== "all" && it.slot !== this.filterSlot) return false;
        if (this.filterSeries !== "all") {
          const ser = getItemSeries(it);
          if (!ser || ser.id !== this.filterSeries) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ae = equippedIdSet.has(a.id) ? 1 : 0;
        const be = equippedIdSet.has(b.id) ? 1 : 0;
        if (ae !== be) return be - ae;
        if (this.sortBy === "newest") {
          return (indexMap.get(b.id) || 0) - (indexMap.get(a.id) || 0);
        }
        if (this.sortBy === "power") {
          return getItemPowerScore(b) - getItemPowerScore(a);
        }
        if (this.sortBy === "level") {
          const lvDiff = (b.level || 0) - (a.level || 0);
          if (lvDiff !== 0) return lvDiff;
        }
        const rarDiff = order.indexOf(a.rarity) - order.indexOf(b.rarity);
        if (rarDiff !== 0) return rarDiff;
        return getItemPowerScore(b) - getItemPowerScore(a);
      });

    this.elInvList.innerHTML = "";
    for (const item of filtered) {
      const isEq = equippedIdSet.has(item.id);
      const card = document.createElement("div");
      card.className = `item-card rarity-${item.rarity} ${isEq ? "equipped-mark" : ""} ${
        this.selectedItemId === item.id ? "selected" : ""
      }`;
      const lvText = item.level > 0 ? ` +${item.level}` : "";
      const effStats = getEffectiveItemStats(item);
      const subText =
        item.slot === "weapon"
          ? `${WEAPON_TYPES[item.weaponType]?.name || ""} / ATK ${effStats.atk}`
          : Object.entries(effStats)
              .map(([k, v]) => `${STAT_META[k]?.label || k} ${STAT_META[k]?.fmt(v) || v}`)
              .join(" / ");

      const lockPrefix = item.locked ? "🔒 " : "";
      const newBadgeHtml = item.isNew ? `<span class="item-new-badge">NEW</span>` : "";
      const iconUrl = getItemIconDataUrl(item);
      const thumbHtml = iconUrl
        ? `<div class="item-card-thumb"><img src="${iconUrl}" alt="${item.name}" /></div>`
        : "";
      card.innerHTML = `
        ${newBadgeHtml}
        ${thumbHtml}
        <div class="item-card-info">
          <span class="item-card-slot">${SLOT_LABELS[item.slot]}・${RARITIES[item.rarity].label}</span>
          <span class="item-card-name text-${item.rarity}">${lockPrefix}${item.name}${lvText}</span>
          <span class="item-card-sub">${subText}</span>
        </div>
      `;
      card.addEventListener("click", () => {
        this.selectedItemId = item.id;
        if (item.isNew) this.cb.onMarkItemSeen?.(item.id);
        if (isDebug) {
          this.cb.onEquipItem(item.id);
        } else {
          this.renderCamp(state, equippedItems, opts);
        }
      });
      this.elInvList.appendChild(card);
    }

    // 5. アイテム詳細＆比較パネル
    const selected = state.inventory.find((i) => i.id === this.selectedItemId) || filtered[0] || null;
    if (selected) this.selectedItemId = selected.id;
    this.renderItemDetail(selected, state, equippedItems, isDebug);
  }

  renderItemDetail(item, state, equippedItems, isDebug = false) {
    if (!item) {
      this.elItemDetail.innerHTML = `<p class="empty-hint">装備を選ぶと詳細・比較が表示されます</p>`;
      return;
    }

    const isEquipped = state.equipped[item.slot] === item.id;
    const currentEq = equippedItems[item.slot];
    const eff = getEffectiveItemStats(item);
    const curEff = currentEq ? getEffectiveItemStats(currentEq) : {};
    const lvText = item.level > 0 ? ` +${item.level}` : "";
    const rar = RARITIES[item.rarity];
    const upCost = getUpgradeCost(item);
    const rerollCost = getRerollCost(item);
    const canReroll = rar.opCount > 0;
    const sellPrice = getSellPrice(item);

    // ステータス行＆比較差分
    const keys = Array.from(new Set([...Object.keys(eff), ...Object.keys(curEff)]));
    const statRowsHtml = keys
      .map((k) => {
        const meta = STAT_META[k];
        if (!meta) return "";
        const val = eff[k] || 0;
        const cur = curEff[k] || 0;
        let diffHtml = "";
        if (!isEquipped && Math.abs(val - cur) > 0.0005) {
          const diff = val - cur;
          const isPct = k === "critRate" || k === "dodge" || k === "attackSpeed";
          const formatted = isPct
            ? `${diff > 0 ? "+" : ""}${Math.round(diff * 100)}%`
            : `${diff > 0 ? "+" : ""}${Math.round(diff)}`;
          diffHtml = ` <span class="${diff > 0 ? "diff-up" : "diff-down"}">(${formatted})</span>`;
        }
        return `<div class="stat-row"><span>${meta.label}</span><span>${meta.fmt(val)}${diffHtml}</span></div>`;
      })
      .join("");

    // 武器固有情報
    let weaponExtraHtml = "";
    if (item.slot === "weapon" && item.weaponType) {
      const wt = WEAPON_TYPES[item.weaponType];
      const wFx = getWeaponUniqueEffect(item);
      weaponExtraHtml = `
        <div class="stat-row"><span>武器種</span><span>${wt.name}</span></div>
        <div class="stat-row"><span>リーチ</span><span>${wt.reach}px</span></div>
        <div class="stat-row"><span>基本間隔</span><span>${wt.attackInterval}s</span></div>
        ${wFx ? `<div class="detail-ops" style="margin-top:6px;border-color:#fbbf2466;"><div style="color:#fde047;font-weight:700;">✦ ${wFx.icon} ${wFx.name}</div><div style="font-size:11px;color:#f3e8ff;margin-top:2px;">${wFx.desc}</div></div>` : ""}
      `;
    }

    // ランダムOP
    const opsHtml =
      item.randomOps && item.randomOps.length > 0
        ? `<div class="detail-ops">${item.randomOps.map((op) => `<div>✦ ${formatRandomOp(op)}</div>`).join("")}</div>`
        : "";

    // 所属シリーズ＆セット効果プレビュー
    let seriesHtml = "";
    const itemSeries = getItemSeries(item);
    if (itemSeries) {
      let eqCount = 0;
      for (const s of ["head", "body", "arms", "waist", "feet"]) {
        if (getItemSeries(equippedItems[s])?.id === itemSeries.id) eqCount += 1;
      }
      const totalParts = Object.values(itemSeries.parts).filter(Boolean).length;
      const fullBonus = getSeriesFullSetBonus(itemSeries);
      seriesHtml = `
        <div class="detail-series-box">
          <div class="detail-series-name">🎀 ${itemSeries.name}セット（${eqCount}/${totalParts}）</div>
          ${(itemSeries.bonuses || [])
            .map(
              (b) =>
                `<div class="detail-series-line ${eqCount >= b.count ? "is-active" : ""}">${eqCount >= b.count ? "✓ " : ""}[${b.count}部位] ${b.label}</div>`
            )
            .join("")}
          ${
            fullBonus
              ? `<div class="detail-series-line ${eqCount >= totalParts ? "is-active" : ""}">${eqCount >= totalParts ? "✓ " : ""}[FULL ${totalParts}部位] ${fullBonus.icon} ${fullBonus.name}: ${fullBonus.desc}</div>`
              : ""
          }
        </div>
      `;
    }

    const canUnequip = isEquipped && item.slot !== "weapon";
    const multiPlan = getMultiUpgradePlan(item, state.gold, 5);
    const transferCandidates = !isDebug
      ? state.inventory
          .map((cand) => ({ cand, nextLv: getTransferResultLevel(cand, item) }))
          .filter((x) => x.nextLv > 0)
          .sort((a, b) => b.nextLv - a.nextLv || (b.cand.level || 0) - (a.cand.level || 0))
      : [];
    const transferHtml =
      transferCandidates.length > 0
        ? `
          <div class="transfer-section">
            <div class="transfer-header">🔁 強化引き継ぎ（元装備は +0 で残ります・無料）</div>
            <div class="transfer-controls">
              <select id="select-transfer-source" class="pixel-select compact-select" title="引き継ぎ元の装備を選択">
                ${transferCandidates
                  .map(
                    ({ cand, nextLv }) =>
                      `<option value="${cand.id}">${cand.name} +${cand.level || 0} → +${nextLv}</option>`
                  )
                  .join("")}
              </select>
              <button id="btn-detail-transfer" class="pixel-btn tiny gold">引き継ぐ</button>
            </div>
          </div>
        `
        : "";
    const dyeCost = getDyeCost(item);
    const nextRarityId = !isDebug ? getNextRarity(item.rarity) : null;
    const synthMaterials = nextRarityId ? getSynthesizeMaterials(item, state.inventory, state.equipped) : [];
    const synthCost = nextRarityId ? getSynthesizeCost(item) : 0;
    const synthHtml =
      nextRarityId && synthMaterials.length >= 1
        ? `
          <div class="transfer-section">
            <div class="transfer-header">🧵 仕立て（レアリティ昇格 → ${RARITIES[nextRarityId].label}）</div>
            ${
              synthMaterials.length >= 2
                ? `<button id="btn-detail-synth" class="pixel-btn small gold" style="width:100%;" ${state.gold < synthCost ? "disabled" : ""}>
                    🧵 ${RARITIES[nextRarityId].label}へ昇格（素材2個・${synthCost} G）
                  </button>`
                : `<div style="font-size:11px;color:#d8c7eb;">同種・同レア未ロック素材: 1 / 2個（あと1個で昇格可能）</div>`
            }
          </div>
        `
        : "";
    const curItemKey = getItemCodexKey(item);
    const unlockedLayeredSet = new Set(Array.isArray(state.unlockedLayeredItems) ? state.unlockedLayeredItems : []);
    const epicDiscoveredSet = new Set(Array.isArray(state.epicDiscoveredItems) ? state.epicDiscoveredItems : []);
    for (const k of unlockedLayeredSet) epicDiscoveredSet.add(k);
    for (const it of state.inventory || []) {
      if (it && (it.rarity === "epic" || it.rarity === "legendary")) epicDiscoveredSet.add(getItemCodexKey(it));
    }
    const isLayeredUnlocked = unlockedLayeredSet.has(curItemKey);
    const isEpicDiscovered = epicDiscoveredSet.has(curItemKey);
    const layeredThreadCost = getLayeredThreadCost(item, itemSeries?.id || null);
    const isCurrentlyLayered =
      !isDebug &&
      state.layered?.[item.slot] &&
      typeof state.layered[item.slot] === "object" &&
      state.layered[item.slot].key === curItemKey;

    // シリーズ一括重ね着可能数（重ね着解放済みパーツ数）
    let seriesLayeredCount = 0;
    if (!isDebug && itemSeries) {
      const catalog = getItemCodexCatalog();
      for (const s of ["head", "body", "arms", "waist", "feet"]) {
        const sid = itemSeries.parts[s];
        if (!sid) continue;
        if ((catalog[s] || []).some((e) => e.spriteId === sid && unlockedLayeredSet.has(e.key))) {
          seriesLayeredCount += 1;
        }
      }
    }

    // OP再抽選の比較選択UI（変更前 vs 変更後）
    const pendingOpsHtml =
      !isDebug && Array.isArray(item.pendingRandomOps)
        ? `
          <div class="reroll-compare-box">
            <div class="reroll-compare-title">🎲 新しいOP候補（採用するか選択）</div>
            <div class="reroll-compare-cols">
              <div class="reroll-col">
                <div class="reroll-col-label">現在</div>
                ${(item.randomOps || []).map((op) => `<div>✦ ${formatRandomOp(op)}</div>`).join("") || "<div>なし</div>"}
              </div>
              <div class="reroll-col is-new">
                <div class="reroll-col-label">新しい候補</div>
                ${item.pendingRandomOps.map((op) => `<div>✦ ${formatRandomOp(op)}</div>`).join("")}
              </div>
            </div>
            <div class="detail-actions-row" style="margin-top:6px;">
              <button id="btn-reroll-accept" class="pixel-btn small primary">✅ 新しいOPを採用</button>
              <button id="btn-reroll-keep" class="pixel-btn small">↩ 元のOPを維持</button>
            </div>
          </div>
        `
        : "";

    // 染色パレットUI
    const dyeHtml =
      !isDebug && item.palette
        ? `
          <div class="dye-section">
            <div class="dye-header">
              <span>🎨 カラー染色（${dyeCost} G）</span>
              ${
                item.dyedHex
                  ? `<button id="btn-dye-reset" class="pixel-btn tiny">元の色に戻す</button>`
                  : ""
              }
            </div>
            <div class="dye-swatches">
              ${DYE_COLORS.map(
                (dc) =>
                  `<button class="dye-dot ${item.dyedHex === dc.hex ? "active" : ""}" data-dye-hex="${dc.hex}" style="background:${dc.hex};" title="${dc.name}（${dyeCost} G）" ${state.gold < dyeCost ? "disabled" : ""}></button>`
              ).join("")}
            </div>
          </div>
        `
        : "";

    this.elItemDetail.innerHTML = `
      <div class="detail-header">
        <h3 class="detail-name text-${item.rarity}">${item.name}${lvText}</h3>
        <div class="detail-meta">${SLOT_LABELS[item.slot]} / ${rar.label} (${rar.jp})</div>
      </div>
      <div class="detail-stats">
        ${weaponExtraHtml}
        ${statRowsHtml}
      </div>
      ${opsHtml}
      ${pendingOpsHtml}
      ${seriesHtml}
      ${transferHtml}
      ${synthHtml}
      ${dyeHtml}
      <div class="detail-actions">
        ${
          canUnequip
            ? `<button id="btn-detail-unequip" class="pixel-btn">👚 装備を外す（インナー）</button>`
            : `<button id="btn-detail-equip" class="pixel-btn primary" ${isEquipped ? "disabled" : ""}>
                ${isEquipped ? "装備中" : "👗 装備する（着せ替え）"}
              </button>`
        }
        ${
          !isDebug
            ? isLayeredUnlocked
              ? `<button id="btn-detail-layered" class="pixel-btn small layered-btn">
                  ${isCurrentlyLayered ? "✨ 重ね着を解除" : "✨ この見た目だけ重ね着"}
                </button>`
              : isEpicDiscovered
                ? `<button id="btn-detail-layered" class="pixel-btn small layered-unlock-btn" ${(state.mirageThreads || 0) < layeredThreadCost ? "disabled" : ""}>
                    🧵 糸×${layeredThreadCost} で重ね着作成
                  </button>`
                : `<button id="btn-detail-layered" class="pixel-btn small layered-unlock-btn" disabled>
                    🔒 重ね着作成はEpic以上で解放（🧵×${layeredThreadCost}）
                  </button>`
            : ""
        }
        ${
          !isDebug && seriesLayeredCount >= 2
            ? `<button id="btn-detail-layered-series" class="pixel-btn small">👗 ${itemSeries.name}を一括重ね着（${seriesLayeredCount}部位）</button>`
            : ""
        }
        ${
          isDebug
            ? `<div class="debug-detail-hint">🧪 デバッグ試着中（強化・売却は無効）</div>`
            : `${
                multiPlan.steps >= 2
                  ? `<div class="detail-actions-row">
                      <button id="btn-detail-upgrade" class="pixel-btn gold" ${state.gold < upCost ? "disabled" : ""}>
                        🔨 強化 +${(item.level || 0) + 1}（${upCost} G）
                      </button>
                      <button id="btn-detail-upgrade-multi" class="pixel-btn gold">
                        ⚡ +${multiPlan.steps}連続（${multiPlan.totalCost} G）
                      </button>
                    </div>`
                  : `<button id="btn-detail-upgrade" class="pixel-btn gold" ${state.gold < upCost ? "disabled" : ""}>
                      🔨 強化 +${(item.level || 0) + 1}（${upCost} G）
                    </button>`
              }
              ${
                canReroll && !item.pendingRandomOps
                  ? `<button id="btn-detail-reroll" class="pixel-btn" ${state.gold < rerollCost ? "disabled" : ""}>
                      🎲 OP再抽選（${rerollCost} G）
                    </button>`
                  : ""
              }
              <div class="detail-actions-row">
                <button id="btn-detail-lock" class="pixel-btn small">
                  ${item.locked ? "🔓 ロック解除" : "🔒 ロック"}
                </button>
                <button id="btn-detail-sell" class="pixel-btn small danger" ${isEquipped || item.locked ? "disabled" : ""}>
                  🪙 売却 +${sellPrice}G
                </button>
              </div>`
        }
      </div>
    `;

    document.getElementById("btn-detail-equip")?.addEventListener("click", () => this.cb.onEquipItem(item.id));
    document.getElementById("btn-detail-unequip")?.addEventListener("click", () => this.cb.onUnequipItem(item.slot));
    document.getElementById("btn-detail-layered")?.addEventListener("click", () => this.cb.onLayeredFromItem?.(item.id));
    document.getElementById("btn-detail-layered-series")?.addEventListener("click", () => this.cb.onLayeredSeriesFromItem?.(item.id));
    document.getElementById("btn-detail-upgrade")?.addEventListener("click", () => this.cb.onUpgradeItem(item.id));
    document.getElementById("btn-detail-upgrade-multi")?.addEventListener("click", () => this.cb.onUpgradeItemMulti?.(item.id, 5));
    document.getElementById("btn-detail-transfer")?.addEventListener("click", () => {
      const srcId = document.getElementById("select-transfer-source")?.value;
      if (srcId) this.cb.onTransferUpgrade?.(srcId, item.id);
    });
    document.getElementById("btn-detail-synth")?.addEventListener("click", () => {
      this.cb.onSynthesizeItem?.(item.id);
    });
    document.getElementById("btn-detail-reroll")?.addEventListener("click", () => this.cb.onRerollItem(item.id));
    document.getElementById("btn-reroll-accept")?.addEventListener("click", () => this.cb.onResolveReroll?.(item.id, true));
    document.getElementById("btn-reroll-keep")?.addEventListener("click", () => this.cb.onResolveReroll?.(item.id, false));
    document.getElementById("btn-dye-reset")?.addEventListener("click", () => this.cb.onDyeItem?.(item.id, null));
    this.elItemDetail.querySelectorAll("[data-dye-hex]").forEach((btn) => {
      btn.addEventListener("click", () => this.cb.onDyeItem?.(item.id, btn.dataset.dyeHex));
    });
    document.getElementById("btn-detail-lock")?.addEventListener("click", () => this.cb.onToggleLockItem(item.id));
    document.getElementById("btn-detail-sell")?.addEventListener("click", () => this.cb.onSellItem(item.id));
  }

  updateStageDesc(difficulty = null) {
    const mode = difficulty === null ? this._lastDifficulty || "normal" : normalizeDifficulty(difficulty);
    const idx = Number(this.elStageSelect.value) || 0;
    const st = STAGES[idx] || STAGES[0];
    const seriesNames = (st.dropSeries || [])
      .map((sid) => EQUIPMENT_SERIES.find((s) => s.id === sid)?.name)
      .filter(Boolean);
    const diffLine =
      mode === "hard"
        ? `<br/><span style="color:#fda4af;font-size:11px;font-weight:700;">🔥 HARD: 敵強化（HP×1.65/ATK×1.35） ・ 獲得G×1.6 ・ 高レア率UP</span>`
        : mode === "endless"
          ? `<br/><span style="color:#d8b4fe;font-size:11px;font-weight:700;">∞ ENDLESS: 歴代ボスが90秒ごとに連続降臨 ・ 獲得G×1.35 ・ 高レア率UP</span>`
          : "";
    if (seriesNames.length > 0) {
      this.elStageDesc.innerHTML = `${st.desc}${diffLine}<br/><span style="color:#fde047;font-size:11px;">🎁 注目ドロップ: ${seriesNames.join(" / ")}</span>`;
    } else {
      this.elStageDesc.innerHTML = `${st.desc}${diffLine}`;
    }
  }

  // 拠点プレビュー用：ダークロマンティック・ブティック調クローゼット背景のオフスクリーンキャッシュ
  getClosetBackdropCanvas(w, h) {
    if (this._closetBackdrop && this._closetBackdrop.width === w && this._closetBackdrop.height === h) {
      return this._closetBackdrop;
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const sx = w / 240;
    const sy = h / 180;
    g.save();
    g.scale(sx, sy);

    const floorY = 146;

    // 1. 深紫の縦ストライプ壁紙
    g.fillStyle = "#2a1b3d";
    g.fillRect(0, 0, 240, floorY);
    g.fillStyle = "#312047";
    for (let x = 0; x < 240; x += 12) {
      g.fillRect(x, 0, 6, floorY);
    }
    // 壁紙のさりげないひし形ドット模様
    g.fillStyle = "rgba(253, 224, 71, 0.05)";
    for (let y = 26; y < floorY - 8; y += 22) {
      for (let x = 9; x < 240; x += 24) {
        const ox = ((y / 22) | 0) % 2 === 0 ? 0 : 12;
        g.fillRect(x + ox, y, 2, 2);
      }
    }

    // 上端モールディング＋金細ライン
    g.fillStyle = "#4d2c3f";
    g.fillRect(0, 0, 240, 12);
    g.fillStyle = "#351b2b";
    g.fillRect(0, 10, 240, 2);
    g.fillStyle = "#d4a359";
    g.fillRect(0, 12, 240, 1.5);

    // 巾木（壁と床の境目）
    g.fillStyle = "#46283a";
    g.fillRect(0, floorY - 6, 240, 6);
    g.fillStyle = "#b5894b";
    g.fillRect(0, floorY - 6, 240, 1);

    // 2. 左側クローゼット・ハンガーラック (x=12..66)
    g.fillStyle = "#22142d";
    g.fillRect(14, 15, 50, floorY - 21);
    // 木枠
    g.fillStyle = "#4d2c3f";
    g.fillRect(12, 13, 3, floorY - 19);
    g.fillRect(63, 13, 3, floorY - 19);
    g.fillRect(12, 13, 54, 3);
    g.fillRect(14, 33, 50, 3); // 上段棚板
    g.fillStyle = "#7a4962";
    g.fillRect(14, 33, 50, 1);

    // 上段ハットボックス（ピンク＆クリーム）
    g.fillStyle = "#be6a8f";
    g.fillRect(18, 21, 20, 12);
    g.fillStyle = "#f2a7c3";
    g.fillRect(17, 19, 22, 4);
    g.fillStyle = "#fde047";
    g.fillRect(27, 19, 2, 14);
    g.fillStyle = "#d9c2a3";
    g.fillRect(42, 23, 17, 10);
    g.fillStyle = "#f3e4cd";
    g.fillRect(41, 21, 19, 3);
    g.fillStyle = "#f472b6";
    g.fillRect(49, 21, 2, 12);

    // ゴールドハンガーポール
    g.fillStyle = "#d4a359";
    g.fillRect(15, 42, 48, 2.5);
    g.fillStyle = "#fef08a";
    g.fillRect(15, 42, 48, 0.8);

    // 吊り下げ衣装4着（落ち着いたブティック配色）
    const garments = [
      { x: 18, w: 10, h: 66, top: "#9e4d73", bot: "#6d2f51", flare: 3, skirt: true },
      { x: 30, w: 9, h: 46, top: "#4f7fa3", bot: "#355878", flare: 1, skirt: false },
      { x: 41, w: 10, h: 58, top: "#7255a3", bot: "#4d3573", flare: 2, skirt: true },
      { x: 52, w: 9, h: 44, top: "#cbbca8", bot: "#9c8d7a", flare: 1, skirt: false },
    ];
    for (const gm of garments) {
      const cx = gm.x + gm.w / 2;
      // ハンガーフック
      g.strokeStyle = "#d4a359";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(cx, 43);
      g.lineTo(cx, 46);
      g.lineTo(gm.x + 1, 50);
      g.moveTo(cx, 46);
      g.lineTo(gm.x + gm.w - 1, 50);
      g.stroke();

      // 服シルエット
      const gr = g.createLinearGradient(0, 49, 0, 49 + gm.h);
      gr.addColorStop(0, gm.top);
      gr.addColorStop(1, gm.bot);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(gm.x + 1, 49);
      g.lineTo(gm.x + gm.w - 1, 49);
      g.lineTo(gm.x + gm.w + gm.flare, 49 + gm.h);
      g.lineTo(gm.x - gm.flare, 49 + gm.h);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(18, 10, 28, 0.55)";
      g.lineWidth = 1;
      g.stroke();

      if (gm.skirt) {
        g.fillStyle = "rgba(255, 255, 255, 0.16)";
        g.fillRect(gm.x + 2, 65, gm.w - 4, 2);
      }
    }

    // 3. 右側飾り棚 (x=174..228)
    g.fillStyle = "#22142d";
    g.fillRect(176, 15, 50, floorY - 21);
    g.fillStyle = "#4d2c3f";
    g.fillRect(174, 13, 3, floorY - 19);
    g.fillRect(225, 13, 3, floorY - 19);
    g.fillRect(174, 13, 54, 3);
    for (const syPos of [48, 86, 120]) {
      g.fillRect(176, syPos, 50, 3);
      g.fillStyle = "#7a4962";
      g.fillRect(176, syPos, 50, 1);
      g.fillStyle = "#4d2c3f";
    }
    // 上段：帽子＆小さな丸箱
    g.fillStyle = "#a85a82";
    g.fillRect(181, 37, 18, 11);
    g.fillStyle = "#e8a5c4";
    g.fillRect(180, 35, 20, 3);
    g.fillStyle = "#f472b6";
    g.fillRect(189, 35, 2, 13);
    g.fillStyle = "#d9c2a3";
    g.fillRect(203, 41, 18, 7);
    g.beginPath();
    g.ellipse(212, 41, 6, 5, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#d4a359";
    g.fillRect(205, 40, 14, 2);

    // 中段：畳んだ服スタック＆香水瓶
    const stacks = ["#b9839f", "#7aa0c4", "#b49ac9"];
    stacks.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(180, 79 - i * 6, 20, 5.5);
      g.fillStyle = "rgba(255,255,255,0.2)";
      g.fillRect(180, 79 - i * 6, 20, 1.5);
    });
    // 香水瓶（ピンク・水色）
    g.fillStyle = "#d4a359";
    g.fillRect(206, 70, 4, 3);
    g.fillStyle = "#f472b6";
    g.fillRect(204, 73, 8, 13);
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.fillRect(205, 75, 2, 7);
    g.fillStyle = "#d4a359";
    g.fillRect(216, 73, 3, 3);
    g.fillStyle = "#7dd3fc";
    g.fillRect(214, 76, 7, 10);

    // 下段：ブーツ＆靴箱
    g.fillStyle = "#6e3d3a";
    g.fillRect(181, 107, 5, 13);
    g.fillRect(181, 115, 9, 5);
    g.fillRect(193, 107, 5, 13);
    g.fillRect(193, 115, 9, 5);
    g.fillStyle = "#5c3354";
    g.fillRect(206, 109, 16, 11);
    g.fillStyle = "#d4a359";
    g.fillRect(212, 114, 4, 2);

    // 最下段：リボン付き小物トランク
    g.fillStyle = "#6b3850";
    g.fillRect(182, 128, 36, 12);
    g.fillStyle = "#d4a359";
    g.fillRect(182, 131, 36, 1.5);
    g.fillRect(198, 130, 4, 4);

    // 4. 中央奥のアンティーク長方形ミラー (x=70..170, y=15..floorY-2：正面全体を完全無彩色に)
    const mx = 70;
    const my = 15;
    const mw = 100;
    const mh = floorY - 17;
    const framePad = 4;

    // 鏡外フレーム（アンティークゴールド）
    const frameGr = g.createLinearGradient(mx, my, mx + mw, my + mh);
    frameGr.addColorStop(0, "#e8c47a");
    frameGr.addColorStop(0.5, "#9c7034");
    frameGr.addColorStop(1, "#c99b4f");
    g.fillStyle = frameGr;
    g.fillRect(mx, my, mw, mh);
    g.strokeStyle = "#2d1a26";
    g.lineWidth = 1.5;
    g.strokeRect(mx, my, mw, mh);

    // 鏡面（完全無彩色ニュートラルグレー：R=G=B）
    const gx = mx + framePad;
    const gy = my + framePad;
    const gw = mw - framePad * 2;
    const gh = mh - framePad * 2;
    const glassGr = g.createLinearGradient(gx, gy, gx, gy + gh);
    glassGr.addColorStop(0, "#6c6c6c");
    glassGr.addColorStop(0.52, "#555555");
    glassGr.addColorStop(1, "#424242");
    g.fillStyle = glassGr;
    g.fillRect(gx, gy, gw, gh);

    // 鏡ガラスの控えめな純白斜め反射光＋内側ベベル線
    g.save();
    g.beginPath();
    g.rect(gx, gy, gw, gh);
    g.clip();
    g.fillStyle = "rgba(255, 255, 255, 0.12)";
    g.beginPath();
    g.moveTo(gx - 2, gy + 74);
    g.lineTo(gx + 54, gy - 2);
    g.lineTo(gx + 70, gy - 2);
    g.lineTo(gx + 14, gy + 74);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255, 255, 255, 0.06)";
    g.beginPath();
    g.moveTo(gx + 12, gy + 118);
    g.lineTo(gx + gw + 4, gy + 18);
    g.lineTo(gx + gw + 10, gy + 28);
    g.lineTo(gx + 18, gy + 128);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(255, 255, 255, 0.22)";
    g.lineWidth = 1;
    g.strokeRect(gx + 2.5, gy + 2.5, gw - 5, gh - 5);
    g.restore();

    // 5. フローリング床 (y=146..180)
    const floorGr = g.createLinearGradient(0, floorY, 0, 180);
    floorGr.addColorStop(0, "#3a2130");
    floorGr.addColorStop(1, "#261420");
    g.fillStyle = floorGr;
    g.fillRect(0, floorY, 240, 180 - floorY);
    g.strokeStyle = "rgba(18, 8, 18, 0.55)";
    g.lineWidth = 1;
    for (let y = floorY + 8; y < 180; y += 9) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(240, y);
      g.stroke();
    }
    // 縦目地
    for (let x = 22; x < 240; x += 48) {
      g.beginPath();
      g.moveTo(x, floorY);
      g.lineTo(x - 10, floorY + 8);
      g.moveTo(x + 24, floorY + 8);
      g.lineTo(x + 12, floorY + 17);
      g.moveTo(x + 8, floorY + 17);
      g.lineTo(x - 6, floorY + 26);
      g.stroke();
    }
    // 壁際ドロップシャドウ
    g.fillStyle = "rgba(10, 4, 16, 0.45)";
    g.fillRect(0, floorY, 240, 4);

    // 中央足元のローズ×金縁楕円ラグマット
    g.fillStyle = "#d4a359";
    g.beginPath();
    g.ellipse(120, 168, 72, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#6e3050";
    g.beginPath();
    g.ellipse(120, 168, 69, 10.5, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255, 224, 240, 0.35)";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(120, 168, 60, 8, 0, 0, Math.PI * 2);
    g.stroke();

    // 6. 左右端のドレープカーテン
    const drawCurtain = (left) => {
      g.save();
      if (!left) {
        g.translate(240, 0);
        g.scale(-1, 1);
      }
      const cg = g.createLinearGradient(0, 0, 16, 0);
      cg.addColorStop(0, "#3b1228");
      cg.addColorStop(0.55, "#642243");
      cg.addColorStop(1, "#44152e");
      g.fillStyle = cg;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(15, 0);
      g.quadraticCurveTo(13, 52, 8, 96);
      g.quadraticCurveTo(15, 134, 14, 180);
      g.lineTo(0, 180);
      g.closePath();
      g.fill();
      // ひだ影
      g.strokeStyle = "rgba(20, 5, 15, 0.45)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(5, 0);
      g.quadraticCurveTo(5, 65, 3, 180);
      g.moveTo(10, 0);
      g.quadraticCurveTo(9, 55, 6, 96);
      g.stroke();
      // 金タッセル紐
      g.fillStyle = "#e8c47a";
      g.fillRect(0, 94, 9, 3);
      g.restore();
    };
    drawCurtain(true);
    drawCurtain(false);

    // 7. 上部ドレッサーライトの柔らかい光円錐（衣装色を妨げないニュートラル白光）
    const lightGr = g.createRadialGradient(120, 16, 6, 120, 95, 108);
    lightGr.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    lightGr.addColorStop(0.5, "rgba(255, 255, 255, 0.04)");
    lightGr.addColorStop(1, "rgba(255, 255, 255, 0)");
    g.fillStyle = lightGr;
    g.fillRect(0, 0, 240, 180);

    g.restore();
    this._closetBackdrop = c;
    return c;
  }

  // 拠点の32x40高頭身キャラクター拡大プレビュー描画
  renderPreview(spriteCache, animTime, weaponOrType = "sword") {
    const weaponType = typeof weaponOrType === "string" ? weaponOrType : weaponOrType?.weaponType || "sword";
    const hold = getWeaponHoldProfile(weaponOrType);
    const ctx = this.previewCtx;
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.getClosetBackdropCanvas(w, h), 0, 0);
    ctx.imageSmoothingEnabled = false;

    // 足元のスポットライト影（歩行時は歩幅に合わせてわずかに伸縮）
    const walkFrameIdx = Math.floor(animTime * WALK_ANIM_FPS) % WALK_FRAME_COUNT;
    const walkPhase = (walkFrameIdx / WALK_FRAME_COUNT) * Math.PI * 2;
    const walkStride = Math.cos(walkPhase);
    const shadowRx = this.previewPose === "walk" ? 40 + Math.abs(walkStride) * 5 : 40;
    ctx.fillStyle = "rgba(18, 8, 28, 0.42)";
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 10, shadowRx, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 歩行プレビュー中は足元に流れる床スクロール線を表示して前進感を演出
    if (this.previewPose === "walk") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 196, 224, 0.22)";
      ctx.lineWidth = 2;
      const scrollSpeed = 95;
      for (let i = 0; i < 4; i++) {
        const raw = ((i * 64) - animTime * scrollSpeed * this.previewFacing) % 256;
        const x = ((raw + 256) % 256) - 8;
        const y = h - 13 + (i % 2) * 5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const scale = 4; // 128x160 高精細PNGをそのまま1:1ネイティブ描画
    const drawW = CHAR_W * scale;
    const drawH = CHAR_H * scale;

    let poseKey = this.previewPose;
    let bodyOffsetX = 0;
    let bodyTilt = 0;
    let handX = 7.0 * scale;
    let handY = 6.2 * scale;
    let weaponAngle = 0.2 + Math.sin(animTime * 3.5) * 0.06;
    let thrustOffset = 0;
    let fxProgress = -1;

    if (this.previewPose === "hurt") {
      poseKey = "hurt";
      const wobble = Math.sin(animTime * 16) * 0.5;
      bodyOffsetX = (-2.2 + wobble) * scale;
      bodyTilt = -0.07;
      handX = 6.2 * scale;
      handY = 6.0 * scale;
      weaponAngle = -0.25;
    } else if (this.previewPose === "walk") {
      // 右前腕のスイング（右脚前→右腕後ろ、左脚前→右腕前）と上下バウンスに武器手元を完全同期
      const bodyDyPx = Math.cos(walkPhase * 2) * 1.9 - 0.1;
      handX = (7.0 - walkStride * 0.9) * scale;
      handY = 6.2 * scale + bodyDyPx;
      weaponAngle = 0.22 + walkStride * 0.22;
    } else if (this.previewPose === "attack") {
      const cycle = weaponType === "dagger" ? 0.72 : weaponType === "greatsword" ? 1.35 : 1.05;
      const t = (animTime % cycle) / cycle;
      if (t < 0.25) {
        poseKey = "idle";
        weaponAngle = 0.2;
      } else if (t < 0.45) {
        // 振りかぶり構え
        const p = (t - 0.25) / 0.2;
        poseKey = "attack0";
        bodyOffsetX = -1.5 * scale;
        bodyTilt = -0.05 * p;
        handX = 5.5 * scale;
        handY = 4.2 * scale;
        if (weaponType === "spear") {
          weaponAngle = 0.12;
          thrustOffset = -4 * scale * p;
        } else if (weaponType === "staff") {
          weaponAngle = -0.65 * p;
        } else {
          weaponAngle = 0.2 - 1.25 * p;
        }
      } else if (t < 0.8) {
        // 踏み込み＋振り抜き
        const p = (t - 0.45) / 0.35;
        poseKey = "attack1";
        bodyOffsetX = Math.sin(p * Math.PI) * 3.5 * scale;
        bodyTilt = 0.08 * (1 - p);
        handX = 8.2 * scale;
        handY = 6.8 * scale;
        fxProgress = p;
        if (weaponType === "spear") {
          weaponAngle = Math.PI / 4;
          thrustOffset = Math.sin(p * Math.PI) * 10 * scale;
        } else if (weaponType === "staff") {
          weaponAngle = -0.65 + Math.sin(p * Math.PI) * 0.35;
        } else {
          const swingArc = weaponType === "greatsword" ? 2.5 : 1.95;
          weaponAngle = -1.05 + Math.min(1, p * 1.25) * swingArc;
        }
      } else {
        poseKey = "idle";
        weaponAngle = 0.2;
      }
    }

    const frame = spriteCache.getFrame(poseKey, animTime);

    ctx.save();
    ctx.translate(w / 2 + bodyOffsetX * this.previewFacing, h / 2 + 2);
    ctx.rotate(bodyTilt * this.previewFacing);
    ctx.scale(this.previewFacing, 1);
    ctx.drawImage(frame, -drawW / 2, -drawH / 2, drawW, drawH);

    // 武器プレビュー（右手位置に保持、全15武器個別の持ち位置＆サイズを反映）
    const wSize = 18 * scale;
    const drawWSize = wSize * hold.scale;
    ctx.save();
    ctx.imageSmoothingEnabled = spriteCache.usingPng;
    ctx.translate(handX + thrustOffset, handY);
    ctx.rotate(weaponAngle + (hold.angleOffset || 0));
    ctx.drawImage(
      spriteCache.weaponCanvas,
      -drawWSize * hold.anchorX,
      -drawWSize * hold.anchorY,
      drawWSize,
      drawWSize
    );
    ctx.restore();

    // 攻撃プレビュー用の武器種別エフェクト
    if (fxProgress >= 0 && fxProgress < 0.85) {
      const alpha = 1 - fxProgress / 0.85;
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      if (weaponType === "spear") {
        ctx.fillStyle = "#72efdd";
        ctx.beginPath();
        ctx.moveTo(12 * scale, 3 * scale);
        ctx.lineTo((24 + fxProgress * 8) * scale, 5 * scale);
        ctx.lineTo(12 * scale, 7 * scale);
        ctx.closePath();
        ctx.fill();
      } else if (weaponType === "staff") {
        const cx = 19 * scale;
        const cy = -7 * scale;
        const r = (3 + fxProgress * 7) * scale;
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, (1 - fxProgress) * 6), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rad = (weaponType === "greatsword" ? 20 : weaponType === "dagger" ? 13 : 16) * scale;
        ctx.strokeStyle = weaponType === "greatsword" ? "#fde047" : "#ffd1e3";
        ctx.lineWidth = weaponType === "greatsword" ? 5 : 3;
        ctx.beginPath();
        ctx.arc(6 * scale, 4 * scale, rad, -1.2, -1.2 + fxProgress * 2.4);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== バトルHUD・モーダル ====================
  updateBattleHud(player, enemyMgr, stage, elapsedTime, elementSys = null) {
    this.elHudStageName.textContent = stage.shortName;
    this.elHudLevel.textContent = player.level;

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.stats.maxHp) * 100));
    this.elHudHpBar.style.width = `${hpPct}%`;
    this.elHudHpText.textContent = `${Math.ceil(player.hp)} / ${player.stats.maxHp}`;

    const expPct = Math.max(0, Math.min(100, (player.exp / player.nextExp) * 100));
    this.elHudExpBar.style.width = `${expPct}%`;
    this.elHudExpText.textContent = `EXP ${Math.floor(expPct)}%`;

    if (elementSys) {
      const elemPct = Math.max(0, Math.min(100, (elementSys.points / elementSys.nextPoints) * 100));
      this.elHudElemBar.style.width = `${elemPct}%`;
      this.elHudElemText.textContent = `属性 ${Math.floor(elementSys.points)} / ${elementSys.nextPoints}`;

      const activeElems = elementSys.getActiveList();
      const buffChips = [];
      if (player.tempBuffs?.atk > 0) buffChips.push(`atk:${Math.ceil(player.tempBuffs.atk)}`);
      if (player.tempBuffs?.aspd > 0) buffChips.push(`aspd:${Math.ceil(player.tempBuffs.aspd)}`);
      if (player.tempBuffs?.speed > 0) buffChips.push(`speed:${Math.ceil(player.tempBuffs.speed)}`);
      const key = activeElems.map((a) => `${a.def.id}:${a.level}`).join(",") + "|" + buffChips.join(",");
      if (this._lastElemBadgeKey !== key) {
        this._lastElemBadgeKey = key;
        const elemHtml = activeElems
          .map(
            (a) =>
              `<span class="elem-chip ${a.def.isUltimate ? "ultimate" : a.def.isFusion ? "fusion" : ""}" style="border-color:${a.def.color}">
                ${a.def.icon}${a.def.name} Lv.${a.level}
              </span>`
          )
          .join("");
        const buffHtml = [
          player.tempBuffs?.atk > 0
            ? `<span class="elem-chip" style="border-color:#fb7185;color:#fda4af;">🔥ATK+35% ${Math.ceil(player.tempBuffs.atk)}s</span>`
            : "",
          player.tempBuffs?.aspd > 0
            ? `<span class="elem-chip" style="border-color:#fde047;color:#fef08a;">⚡速度+35% ${Math.ceil(player.tempBuffs.aspd)}s</span>`
            : "",
          player.tempBuffs?.speed > 0
            ? `<span class="elem-chip" style="border-color:#38bdf8;color:#7dd3fc;">💨移動+35% ${Math.ceil(player.tempBuffs.speed)}s</span>`
            : "",
        ].join("");
        this.elHudElements.innerHTML = elemHtml + buffHtml;
      }
    }

    const mm = String(Math.floor(elapsedTime / 60)).padStart(2, "0");
    const ss = String(Math.floor(elapsedTime % 60)).padStart(2, "0");
    this.elHudTimer.textContent = `${mm}:${ss}`;

    this.elHudKills.textContent = enemyMgr.kills;
    this.elHudGold.textContent = enemyMgr.goldEarned;
    this.elHudChests.textContent = enemyMgr.lootEarned.length;
    if (this.elHudThreads) this.elHudThreads.textContent = enemyMgr.threadsEarned || 0;

    // 回避ステップボタンのクールダウン表示
    if (this.elDashBtn) {
      const cd = player.dashCooldown || 0;
      const ready = cd <= 0;
      this.elDashBtn.classList.toggle("is-cooldown", !ready);
      this.elDashBtn.disabled = !ready;
      if (this.elDashBtnCd) {
        this.elDashBtnCd.classList.toggle("hidden", ready);
        if (!ready) this.elDashBtnCd.textContent = `${cd.toFixed(1)}s`;
      }
      if (this.elDashBtnLabel) {
        this.elDashBtnLabel.classList.toggle("hidden", !ready);
      }
    }

    // ボスHPバー
    const boss = enemyMgr.bossRef;
    if (boss && !boss.dead) {
      this.elBossWrap.classList.remove("hidden");
      this.elBossName.textContent = boss.bossWaveLabel
        ? `${boss.bossWaveLabel} ${boss.name || "BOSS"}`
        : boss.name || "👑 BOSS";
      this.elBossHpBar.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.elBossWrap.classList.add("hidden");
    }
  }

  showToast(message) {
    const el = document.createElement("div");
    el.className = "battle-toast";
    el.textContent = message;
    this.elToastContainer.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  showLevelUpModal(choices, onSelect, { rerollsLeft = 0, onReroll = null } = {}) {
    this.elLevelupChoices.innerHTML = "";
    this._choiceTriggers = [];
    this._choiceRerollTrigger = null;
    choices.forEach((ch, idx) => {
      const card = document.createElement("button");
      card.className = "choice-card";
      card.innerHTML = `
        <span class="choice-key-hint">${idx + 1}</span>
        <div class="choice-icon">${ch.icon}</div>
        <div class="choice-title">${ch.title}</div>
        <div class="choice-desc">${ch.desc}</div>
      `;
      const pick = () => {
        this._choiceTriggers = [];
        this._choiceRerollTrigger = null;
        onSelect(ch);
      };
      this._choiceTriggers.push(pick);
      card.addEventListener("click", pick);
      this.elLevelupChoices.appendChild(card);
    });
    if (this.elBtnRerollLevelup) {
      const canReroll = rerollsLeft > 0 && typeof onReroll === "function";
      this.elBtnRerollLevelup.textContent = `🎲 引き直す（残り ${rerollsLeft} 回）[R]`;
      this.elBtnRerollLevelup.disabled = !canReroll;
      const doReroll = () => {
        if (!canReroll) return;
        this._choiceTriggers = [];
        this._choiceRerollTrigger = null;
        onReroll();
      };
      this.elBtnRerollLevelup.onclick = doReroll;
      if (canReroll) this._choiceRerollTrigger = doReroll;
    }
    this.showScreen("LEVELUP");
  }

  showElementModal(choices, onSelect, { rerollsLeft = 0, onReroll = null } = {}) {
    const isAllUltimate = choices.length > 0 && choices.every((c) => c.isUltimate);
    const titleEl = this.elementModal.querySelector(".modal-title");
    const subEl = this.elementModal.querySelector(".modal-subtitle");
    if (titleEl && subEl) {
      if (isAllUltimate) {
        titleEl.textContent = "👑 全属性統合・究極覚醒！ 👑";
        subEl.textContent = "四大元素をすべて極めました！究極の魔法系統を1つ選んでください（1〜3キー可）";
      } else {
        titleEl.textContent = "🔮 属性覚醒！ 🔮";
        subEl.textContent = "武器に付与・強化する属性を1つ選んでください（2属性で合成、4属性で究極覚醒！ / 1〜3キー可）";
      }
    }

    this.elElementChoices.innerHTML = "";
    this._choiceTriggers = [];
    this._choiceRerollTrigger = null;
    choices.forEach((ch, idx) => {
      const card = document.createElement("button");
      const extraClass = ch.isUltimate ? "ultimate-choice" : ch.isFusion ? "fusion-choice" : "";
      card.className = `choice-card ${extraClass}`;
      card.style.borderColor = ch.isUltimate ? "#fef08a" : ch.isFusion ? "#fde047" : ch.def.color;
      const hintsHtml =
        Array.isArray(ch.hints) && ch.hints.length > 0
          ? `<div class="choice-hints">${ch.hints.map((h) => `<div class="choice-hint-line">${h}</div>`).join("")}</div>`
          : "";
      card.innerHTML = `
        <span class="choice-key-hint">${idx + 1}</span>
        <div class="choice-badge">${ch.badge}</div>
        <div class="choice-icon">${ch.def.icon}</div>
        <div class="choice-title" style="color:${ch.def.color}">${ch.title}</div>
        <div class="choice-desc">${ch.desc}</div>
        ${hintsHtml}
      `;
      const pick = () => {
        this._choiceTriggers = [];
        this._choiceRerollTrigger = null;
        onSelect(ch);
      };
      this._choiceTriggers.push(pick);
      card.addEventListener("click", pick);
      this.elElementChoices.appendChild(card);
    });
    if (this.elBtnRerollElement) {
      const canReroll = !isAllUltimate && rerollsLeft > 0 && typeof onReroll === "function";
      this.elBtnRerollElement.textContent = isAllUltimate
        ? "👑 究極3系統がすべて出現中"
        : `🎲 引き直す（残り ${rerollsLeft} 回）[R]`;
      this.elBtnRerollElement.disabled = !canReroll;
      const doReroll = () => {
        if (!canReroll) return;
        this._choiceTriggers = [];
        this._choiceRerollTrigger = null;
        onReroll();
      };
      this.elBtnRerollElement.onclick = doReroll;
      if (canReroll) this._choiceRerollTrigger = doReroll;
    }
    this.showScreen("ELEMENT_UP");
  }

  showResultModal({
    cleared,
    elapsedTime,
    kills,
    gold,
    threads = 0,
    newlyUnlockedLayered = [],
    loot,
    state = null,
    canManageLoot = false,
    nextStageIndex = null,
    newlyUnlockedStage = null,
    battleReport = null,
    isHard = false,
    isEndless = false,
  }) {
    this._lastResultPayload = { cleared, elapsedTime, kills, gold, threads, newlyUnlockedLayered, loot, canManageLoot, battleReport, isHard, isEndless };
    this._nextStageIndex = nextStageIndex;
    this.elResultTitle.textContent = isEndless
      ? "∞ ENDLESS RESULT ∞"
      : cleared
        ? isHard
          ? "🔥 HARD STAGE CLEAR! 🔥"
          : "🎉 STAGE CLEAR! 🎉"
        : "💫 帰還しました";
    this.elResultSubtitle.textContent = isEndless
      ? "エンドレス挑戦おつかれさま！獲得した戦利品を持ち帰りました！"
      : cleared
        ? "ボスを撃破しました！戦利品を持って拠点へ帰りましょう！"
        : "獲得したゴールドと装備はすべて持ち帰れます。装備を整えて再挑戦しよう！";

    if (this.elResultUnlockBanner) {
      const banners = [];
      if (newlyUnlockedStage) {
        banners.push(`🔓 新ステージ解放: ${newlyUnlockedStage.name}！`);
      }
      if (Array.isArray(newlyUnlockedLayered) && newlyUnlockedLayered.length > 0) {
        const previewNames = newlyUnlockedLayered.slice(0, 3).join(" / ");
        const extra = newlyUnlockedLayered.length > 3 ? ` ほか${newlyUnlockedLayered.length - 3}件` : "";
        banners.push(`🧵 重ね着作成可能: ${previewNames}${extra}`);
      }
      if (banners.length > 0) {
        this.elResultUnlockBanner.textContent = banners.join("　｜　");
        this.elResultUnlockBanner.classList.remove("hidden");
      } else {
        this.elResultUnlockBanner.textContent = "";
        this.elResultUnlockBanner.classList.add("hidden");
      }
    }
    if (this.elResultNextBtn) {
      const hasNext = nextStageIndex !== null && STAGES[nextStageIndex];
      this.elResultNextBtn.classList.toggle("hidden", !hasNext);
      if (hasNext) {
        this.elResultNextBtn.textContent = `▶ 次へ: ${STAGES[nextStageIndex].shortName}`;
      }
    }

    const mm = String(Math.floor(elapsedTime / 60)).padStart(2, "0");
    const ss = String(Math.floor(elapsedTime % 60)).padStart(2, "0");

    this.elResultSummary.innerHTML = `
      <div class="result-stat-box"><div class="result-stat-label">生存時間</div><div class="result-stat-val">${mm}:${ss}</div></div>
      <div class="result-stat-box"><div class="result-stat-label">討伐数</div><div class="result-stat-val">${kills}</div></div>
      <div class="result-stat-box"><div class="result-stat-label">獲得ゴールド</div><div class="result-stat-val">+${gold} G</div></div>
      <div class="result-stat-box"><div class="result-stat-label">幻影の糸</div><div class="result-stat-val" style="color:#e9d5ff;">🧵 +${threads}</div></div>
    `;

    this.renderBattleReport(battleReport);
    this.renderResultLootList(loot, state, canManageLoot);
    this.showScreen("RESULT");
  }

  getDamageSourceMeta(sourceId, weaponName = null) {
    if (sourceId === "weapon") {
      return { icon: "⚔️", label: weaponName || "武器攻撃", color: "#ff8fb3" };
    }
    if (sourceId === "set_bonus") {
      return { icon: "✨", label: "セット効果", color: "#fde047" };
    }
    if (sourceId === "counter_nova") {
      return { icon: "💥", label: "反撃ノヴァ", color: "#fb7185" };
    }
    const el = ALL_ELEMENTS[sourceId];
    if (el) {
      return { icon: el.icon, label: el.name, color: el.color || "#c084fc" };
    }
    return { icon: "✦", label: sourceId, color: "#94a3b8" };
  }

  renderBattleReport(report) {
    if (!this.elResultReportSection || !this.elResultReportMeta || !this.elResultReportBars) return;
    if (!report || !report.totalDamage || report.totalDamage <= 0 || !report.breakdown?.length) {
      this.elResultReportSection.classList.add("hidden");
      this.elResultReportMeta.innerHTML = "";
      this.elResultReportBars.innerHTML = "";
      return;
    }

    this.elResultReportSection.classList.remove("hidden");
    const fmt = (n) => Math.round(n || 0).toLocaleString();

    this.elResultReportMeta.innerHTML = `
      <div class="report-meta-chip">総ダメ <strong>${fmt(report.totalDamage)}</strong></div>
      <div class="report-meta-chip">平均DPS <strong>${fmt(report.dps)}/s</strong></div>
      <div class="report-meta-chip">最大ヒット <strong>${fmt(report.maxHitDamage)}</strong></div>
      <div class="report-meta-chip">実測クリ <strong>${report.critRate}%</strong></div>
    `;

    const maxDmg = report.breakdown[0].damage || 1;
    this.elResultReportBars.innerHTML = report.breakdown
      .map((row) => {
        const meta = this.getDamageSourceMeta(row.id, report.weaponName);
        const widthPct = Math.max(2, Math.round((row.damage / maxDmg) * 100));
        return `
          <div class="report-bar-row">
            <div class="report-bar-head">
              <span class="report-bar-name" style="color:${meta.color}">${meta.icon} ${meta.label}</span>
              <span class="report-bar-nums">${fmt(row.damage)}（${row.pct.toFixed(1)}% / ${fmt(row.dps)}/s）</span>
            </div>
            <div class="report-bar-track">
              <div class="report-bar-fill" style="width:${widthPct}%;background:${meta.color};"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  renderResultLootList(loot, state, canManageLoot) {
    if (!loot || loot.length === 0) {
      this.elResultLootList.innerHTML = `<p class="empty-hint">今回は装備ドロップがありませんでした</p>`;
      return;
    }

    const invMap = new Map((state?.inventory || []).map((i) => [i.id, i]));
    const eqIds = new Set(Object.values(state?.equipped || {}));

    this.elResultLootList.innerHTML = "";
    for (const rawItem of loot) {
      const rar = RARITIES[rawItem.rarity];
      const liveItem = canManageLoot ? invMap.get(rawItem.id) : rawItem;
      const isSold = canManageLoot && !liveItem;
      const isEquipped = Boolean(liveItem && eqIds.has(liveItem.id));
      const isLocked = Boolean(liveItem?.locked);
      const sellPrice = getSellPrice(liveItem || rawItem);

      const row = document.createElement("div");
      row.className = `loot-row ${isSold ? "is-sold" : ""}`;
      row.style.borderLeftColor = rar.colorHex;

      const actionsHtml = !canManageLoot
        ? `<span class="text-${rawItem.rarity}">${rar.label}</span>`
        : isSold
          ? `<span class="codex-owned-tag">売却済</span>`
          : `
            <div class="loot-row-actions">
              <button class="pixel-btn tiny ${isEquipped ? "" : "primary"}" data-res-equip="${rawItem.id}" ${isEquipped ? "disabled" : ""}>${isEquipped ? "装備中" : "👗 装備"}</button>
              <button class="pixel-btn tiny" data-res-lock="${rawItem.id}">${isLocked ? "🔓" : "🔒"}</button>
              <button class="pixel-btn tiny danger" data-res-sell="${rawItem.id}" ${isEquipped || isLocked ? "disabled" : ""}>🪙 +${sellPrice}G</button>
            </div>
          `;

      row.innerHTML = `
        <div class="loot-row-main">
          <span class="text-${rawItem.rarity}"><strong>${isLocked ? "🔒 " : ""}${rawItem.name}</strong>（${SLOT_LABELS[rawItem.slot]} / ${rar.label}）</span>
        </div>
        ${actionsHtml}
      `;

      row.querySelector("[data-res-equip]")?.addEventListener("click", () => {
        this.cb.onResultEquipItem?.(rawItem.id);
      });
      row.querySelector("[data-res-lock]")?.addEventListener("click", () => {
        this.cb.onResultToggleLockItem?.(rawItem.id);
      });
      row.querySelector("[data-res-sell]")?.addEventListener("click", () => {
        this.cb.onResultSellItem?.(rawItem.id);
      });

      this.elResultLootList.appendChild(row);
    }
  }

  refreshResultLootList(state) {
    if (!this._lastResultPayload) return;
    this.renderResultLootList(this._lastResultPayload.loot, state, this._lastResultPayload.canManageLoot);
  }

  // ==================== 拠点ショップモーダル ====================
  renderShopModal(state, opts = {}) {
    if (!this.shopModal) return;
    if ("lastResult" in opts) {
      this._lastShopResult = opts.lastResult;
    }
    this.shopModal.classList.remove("hidden");
    if (this.elShopGold) this.elShopGold.textContent = state.gold.toLocaleString();

    const maxStage = STAGES[Math.min(STAGES.length - 1, state.unlockedStageIndex || 0)] || STAGES[0];
    if (this.elShopSubtitle) {
      this.elShopSubtitle.textContent = `解放済み最高ステージ（${maxStage.shortName}）相当の装備が排出されます`;
    }

    // 図鑑未登録の防具数をカウント
    const catalog = getItemCodexCatalog();
    const discovered = new Set(state.discoveredItems || []);
    for (const it of state.inventory || []) discovered.add(getItemCodexKey(it));
    let unownedArmorCount = 0;
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      for (const entry of catalog[slot] || []) {
        if (!discovered.has(entry.key)) unownedArmorCount += 1;
      }
    }

    if (this.elShopBoxList) {
      this.elShopBoxList.innerHTML = "";
      for (const box of SHOP_BOXES) {
        const canAfford = state.gold >= box.price;
        const card = document.createElement("div");
        card.className = `shop-box-card ${box.id === "premium" ? "is-premium" : box.id === "wardrobe" ? "is-wardrobe" : ""}`;
        const metaHtml = box.unownedPriority
          ? `<div class="shop-box-meta">${unownedArmorCount > 0 ? `未登録防具 残り ${unownedArmorCount} 種` : "全防具コンプ済！（Rare以上確定）"}</div>`
          : "";
        card.innerHTML = `
          <div class="shop-box-icon">${box.icon}</div>
          <div class="shop-box-name">${box.name}</div>
          <div class="shop-box-desc">${box.desc}</div>
          ${metaHtml}
          <button class="pixel-btn small ${canAfford ? "gold" : ""}" data-shop-buy="${box.id}" ${canAfford ? "" : "disabled"}>
            🪙 ${box.price} G で購入
          </button>
        `;
        card.querySelector("[data-shop-buy]")?.addEventListener("click", () => {
          this.cb.onBuyShopBox?.(box.id);
        });
        this.elShopBoxList.appendChild(card);
      }
    }

    // 排出結果エリア
    if (this.elShopResultArea) {
      const res = this._lastShopResult;
      if (!res || !res.item) {
        this.elShopResultArea.classList.add("hidden");
        this.elShopResultArea.innerHTML = "";
      } else {
        const liveItem = (state.inventory || []).find((i) => i.id === res.item.id);
        const item = liveItem || res.item;
        const isSold = !liveItem;
        const isEquipped = Boolean(liveItem && state.equipped?.[liveItem.slot] === liveItem.id);
        const rar = RARITIES[item.rarity];
        const eff = getEffectiveItemStats(item);
        const subText =
          item.slot === "weapon"
            ? `${WEAPON_TYPES[item.weaponType]?.name || ""} / ATK ${eff.atk}`
            : Object.entries(eff)
                .map(([k, v]) => `${STAT_META[k]?.label || k} ${STAT_META[k]?.fmt(v) || v}`)
                .join(" / ");
        const opsText = (item.randomOps || []).map((op) => `✦ ${formatRandomOp(op)}`).join(" / ");
        const iconUrl = getItemIconDataUrl(item);
        const sellPrice = getSellPrice(item);

        this.elShopResultArea.classList.remove("hidden");
        this.elShopResultArea.style.borderColor = rar.colorHex;
        this.elShopResultArea.innerHTML = `
          <div class="shop-result-item">
            ${iconUrl ? `<div class="item-card-thumb"><img src="${iconUrl}" alt="${item.name}" /></div>` : ""}
            <div class="shop-result-info">
              <div class="shop-result-badge">${res.isNew ? "✨ NEW 図鑑登録！" : "🎁 獲得装備"}（${SLOT_LABELS[item.slot]} / ${rar.label}）</div>
              <div class="detail-name text-${item.rarity}" style="font-size:14px;">${item.locked ? "🔒 " : ""}${item.name}</div>
              <div class="item-card-sub">${subText}${opsText ? ` / ${opsText}` : ""}</div>
            </div>
          </div>
          <div class="shop-result-actions">
            ${
              isSold
                ? `<span class="codex-owned-tag">売却済</span>`
                : `
                  <button class="pixel-btn small ${isEquipped ? "" : "primary"}" id="btn-shop-res-equip" ${isEquipped ? "disabled" : ""}>${isEquipped ? "装備中" : "👗 装備する"}</button>
                  <button class="pixel-btn small" id="btn-shop-res-lock">${item.locked ? "🔓 解除" : "🔒 ロック"}</button>
                  <button class="pixel-btn small danger" id="btn-shop-res-sell" ${isEquipped || item.locked ? "disabled" : ""}>🪙 売却 +${sellPrice}G</button>
                `
            }
          </div>
        `;
        document.getElementById("btn-shop-res-equip")?.addEventListener("click", () => {
          this.cb.onShopEquipItem?.(item.id);
        });
        document.getElementById("btn-shop-res-lock")?.addEventListener("click", () => {
          this.cb.onShopToggleLockItem?.(item.id);
        });
        document.getElementById("btn-shop-res-sell")?.addEventListener("click", () => {
          this.cb.onShopSellItem?.(item.id);
        });
      }
    }
  }

  // 一時停止モーダル描画
  showPauseModal(player, elementSys) {
    const s = player.stats;
    this.elPauseStats.innerHTML = `
      <div class="stat-row"><span>HP</span><span class="stat-val">${Math.ceil(player.hp)} / ${s.maxHp}</span></div>
      <div class="stat-row"><span>攻撃力</span><span class="stat-val">${s.atk}</span></div>
      <div class="stat-row"><span>防御力</span><span class="stat-val">${s.def}</span></div>
      <div class="stat-row"><span>移動速度</span><span class="stat-val">${s.moveSpeed}</span></div>
      <div class="stat-row"><span>攻撃間隔</span><span class="stat-val">${s.attackInterval.toFixed(2)}s</span></div>
      <div class="stat-row"><span>リーチ</span><span class="stat-val">${s.reach}px</span></div>
      <div class="stat-row"><span>クリ率</span><span class="stat-val">${Math.round(s.critRate * 100)}%</span></div>
      <div class="stat-row"><span>回避率</span><span class="stat-val">${Math.round(s.dodge * 100)}%</span></div>
    `;

    const active = elementSys ? elementSys.getActiveList() : [];
    if (active.length === 0) {
      this.elPauseElements.innerHTML = `<p class="empty-hint">まだ属性を取得していません（属性オーブを集めよう！）</p>`;
    } else {
      this.elPauseElements.innerHTML = active
        .map(
          (a) => `
          <div class="pause-elem-row" style="border-left-color:${a.def.color}">
            <strong style="color:${a.def.color}">${a.def.icon} ${a.def.name} Lv.${a.level}</strong>
            <div style="color:#d7c7ea;margin-top:2px;">${a.def.desc(a.level)}</div>
          </div>
        `
        )
        .join("");
    }
    this.showScreen("PAUSED");
  }

  // 図鑑＆実績モーダル描画
  renderCodex(state, spriteCache = null) {
    this.codexModal.classList.remove("hidden");
    const discovered = new Set(state.discoveredElements || []);

    if (this.codexTab === "elements") {
      const renderSection = (title, list) => {
        const cards = Object.values(list)
          .map((el) => {
            const unlocked = discovered.has(el.id);
            const recipe = el.recipeLabel ? `<div style="color:#fde047;">合成: ${el.recipeLabel}</div>` : "";
            return `
              <div class="codex-entry ${unlocked ? "" : "locked"}" style="border-color:${unlocked ? el.color : "#523b70"}">
                <div style="font-weight:900;font-size:13px;color:${unlocked ? el.color : "#a695ba"}">
                  ${unlocked ? el.icon : "❓"} ${unlocked ? el.name : "未発見"}
                </div>
                ${recipe}
                <div style="color:#d8c7eb;">${unlocked ? el.desc(1) : "バトル中に覚醒させると詳細が解放されます"}</div>
              </div>
            `;
          })
          .join("");
        return `<h3 class="panel-subtitle" style="margin-top:6px;">${title}</h3><div class="codex-grid">${cards}</div>`;
      };

      this.elCodexBody.innerHTML =
        renderSection("基本4属性", BASE_ELEMENTS) +
        renderSection("2属性合成（全6種）", FUSION_ELEMENTS) +
        renderSection("全属性統合・究極3系統", ULTIMATE_ELEMENTS);
    } else if (this.codexTab === "items") {
      const catalog = getItemCodexCatalog();
      const discoveredItems = new Set(state.discoveredItems || []);
      const ownedItems = new Set((state.inventory || []).map((it) => getItemCodexKey(it)));
      for (const k of ownedItems) discoveredItems.add(k);
      const unlockedLayeredSet = new Set(Array.isArray(state.unlockedLayeredItems) ? state.unlockedLayeredItems : []);
      const epicDiscoveredSet = new Set(Array.isArray(state.epicDiscoveredItems) ? state.epicDiscoveredItems : []);
      for (const k of unlockedLayeredSet) epicDiscoveredSet.add(k);
      for (const it of state.inventory || []) {
        if (it && (it.rarity === "epic" || it.rarity === "legendary")) epicDiscoveredSet.add(getItemCodexKey(it));
      }
      const mirageThreads = state.mirageThreads || 0;
      const layered = state.layered || {};

      let totalCount = 0;
      let unlockedCount = 0;
      let layeredUnlockedCount = 0;
      for (const slot of SLOTS) {
        for (const entry of catalog[slot]) {
          totalCount++;
          if (discoveredItems.has(entry.key)) unlockedCount++;
          if (unlockedLayeredSet.has(entry.key)) layeredUnlockedCount++;
        }
      }
      const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

      // 現在の重ね着スロット一覧バー
      const activeLayeredCount = SLOTS.filter((s) => Boolean(layered[s])).length;
      const layeredSlotsHtml = SLOTS.map((slot) => {
        const cur = layered[slot];
        let label = "実装備";
        if (cur === "__hide__") label = "非表示（インナー）";
        else if (cur && cur.key) {
          const found = (catalog[slot] || []).find((e) => e.key === cur.key);
          const colorSuffix = found && found.palettes?.length > 1 ? ` (色${(cur.paletteIndex || 0) + 1})` : "";
          label = found ? `${found.name}${colorSuffix}` : "設定中";
        }
        const canHide = slot !== "weapon";
        const isHidden = cur === "__hide__";
        const isLayeredObj = Boolean(cur && typeof cur === "object" && cur.key);
        const dyeBadgeHtml =
          isLayeredObj && cur.dyedHex
            ? `<span class="layered-dye-badge" style="background:${cur.dyedHex}" title="染色中"></span>`
            : "";
        const dyeRowHtml = isLayeredObj
          ? `
            <div class="layered-dye-row">
              <span class="layered-dye-label">🎨</span>
              ${DYE_COLORS.map(
                (dc) =>
                  `<button class="layered-dye-dot ${cur.dyedHex === dc.hex ? "active" : ""}" style="background:${dc.hex};" title="${dc.name}（無料）" data-layer-dye-slot="${slot}" data-layer-dye-hex="${dc.hex}"></button>`
              ).join("")}
              ${
                cur.dyedHex
                  ? `<button class="layered-mini-btn reset" data-layer-dye-slot="${slot}" data-layer-dye-hex="" title="元の色に戻す">元色</button>`
                  : ""
              }
            </div>
          `
          : "";
        return `
          <div class="layered-slot-chip ${cur ? "active" : ""}">
            <div class="layered-slot-head">
              <span class="layered-slot-name"><strong>${SLOT_LABELS[slot]}</strong>: ${dyeBadgeHtml}${label}</span>
              <span class="layered-slot-btns">
                ${
                  canHide
                    ? `<button class="layered-mini-btn ${isHidden ? "is-on" : ""}" data-layer-hide="${slot}" title="インナー素体を表示">${isHidden ? "非表示中" : "非表示"}</button>`
                    : ""
                }
                ${
                  cur
                    ? `<button class="layered-mini-btn reset" data-layer-reset="${slot}" title="実装備の見た目に戻す">戻す</button>`
                    : ""
                }
              </span>
            </div>
            ${dyeRowHtml}
          </div>
        `;
      }).join("");

      const sectionsHtml = SLOTS.map((slot) => {
        const entries = catalog[slot];
        const slotUnlocked = entries.filter((e) => discoveredItems.has(e.key)).length;
        const cards = entries
          .map((entry) => {
            const unlocked = discoveredItems.has(entry.key);
            const layeredUnlocked = unlockedLayeredSet.has(entry.key);
            const epicDiscovered = epicDiscoveredSet.has(entry.key);
            const owned = ownedItems.has(entry.key);
            const entrySeries = getItemSeries(entry);
            const threadCost = getLayeredThreadCost(entry, entrySeries?.id || null);
            const curLayer = layered[slot];
            const isLayered = Boolean(curLayer && typeof curLayer === "object" && curLayer.key === entry.key);
            const pals = entry.palettes && entry.palettes.length > 0 ? entry.palettes : [entry.palette];
            const selectedPalIdx = isLayered
              ? (curLayer.paletteIndex || 0) % pals.length
              : (this.codexPaletteChoices[entry.key] || 0) % pals.length;
            const basePal = pals[selectedPalIdx] || entry.palette;
            const previewPal = isLayered && curLayer.dyedHex ? { ...basePal, "1": curLayer.dyedHex } : basePal;
            const previewEntry = { ...entry, palette: previewPal };
            const iconUrl = getItemIconDataUrl(previewEntry);
            const thumbHtml = iconUrl
              ? `<div class="codex-item-thumb ${unlocked ? "" : "silhouette"}"><img src="${iconUrl}" alt="${unlocked ? entry.name : "未発見"}" /></div>`
              : "";

            let statsText = "バトルの宝箱から入手すると解放されます";
            if (unlocked) {
              if (entry.slot === "weapon" && entry.weaponType) {
                const wt = WEAPON_TYPES[entry.weaponType];
                const wFx = getWeaponUniqueEffect(entry);
                statsText = `${wt.name} / 基本ATK ${wt.baseAtk} / リーチ ${wt.reach}px${wFx ? `<br/><span style="color:#fde047;">✦ ${wFx.icon} ${wFx.name}: ${wFx.desc}</span>` : ""}`;
              } else {
                statsText = Object.entries(entry.baseStats || {})
                  .map(([k, v]) => `${STAT_META[k]?.label || k} ${STAT_META[k]?.fmt(v) || v}`)
                  .join(" / ");
              }
            }

            const statusBadge = unlocked
              ? `<span class="codex-owned-tag ${isLayered ? "layered" : layeredUnlocked ? (owned ? "owned" : "") : epicDiscovered ? "ready" : "lock"}">${isLayered ? "✨ 重ね着中" : layeredUnlocked ? (owned ? "所持中" : "入手済") : epicDiscovered ? "🧵 作成可" : "🔒 Epic未入手"}</span>`
              : "";

            // 色違いスウォッチ＆重ね着適用／作成ボタン（図鑑登録済みのみ表示）
            let layeredActionHtml = "";
            if (unlocked) {
              if (layeredUnlocked) {
                const swatchesHtml =
                  pals.length > 1
                    ? `<div class="codex-swatches">${pals
                        .map((pal, idx) => {
                          const swatchColor = pal["1"] || pal.g || pal.b || "#ffffff";
                          return `<button class="codex-swatch-btn ${idx === selectedPalIdx ? "active" : ""}" style="background:${swatchColor}" title="色${idx + 1}" data-swatch-slot="${slot}" data-swatch-key="${entry.key}" data-swatch-idx="${idx}"></button>`;
                        })
                        .join("")}</div>`
                    : "";
                const btnLabel = isLayered ? "✓ 重ね着解除" : "✨ 見た目に反映";
                layeredActionHtml = `
                  <div class="codex-layer-actions">
                    ${swatchesHtml}
                    <button class="layered-apply-btn ${isLayered ? "is-applied" : ""}" data-apply-slot="${slot}" data-apply-key="${entry.key}" data-apply-pal="${selectedPalIdx}">${btnLabel}</button>
                  </div>
                `;
              } else if (epicDiscovered) {
                layeredActionHtml = `
                  <div class="codex-layer-actions">
                    <button class="layered-unlock-btn" data-unlock-slot="${slot}" data-unlock-key="${entry.key}" ${mirageThreads < threadCost ? "disabled" : ""} title="幻影の糸を消費して重ね着を作成">🧵 糸×${threadCost} で作成</button>
                  </div>
                `;
              } else {
                layeredActionHtml = `
                  <div class="codex-layer-actions">
                    <button class="layered-unlock-btn" disabled title="Epic以上を入手（または仕立て昇格）すると幻影の糸で作成できます">🔒 Epic以上（🧵×${threadCost}）</button>
                  </div>
                `;
              }
            }

            return `
              <div class="codex-entry codex-item-entry ${unlocked ? "" : "locked"} ${isLayered ? "is-layered-card" : ""}">
                ${thumbHtml}
                <div class="codex-item-info">
                  <div class="codex-item-head">
                    <span class="codex-item-name">${unlocked ? entry.name : "❓ 未発見"}</span>
                    ${statusBadge}
                  </div>
                  <div class="codex-item-stats">${statsText}</div>
                  ${layeredActionHtml}
                </div>
              </div>
            `;
          })
          .join("");
        return `
          <h3 class="panel-subtitle" style="margin-top:6px;">${SLOT_LABELS[slot]}（${slotUnlocked} / ${entries.length}）</h3>
          <div class="codex-grid">${cards}</div>
        `;
      }).join("");

      const prevScrollTop = this.elCodexBody.scrollTop;
      this.elCodexBody.innerHTML = `
        <div class="codex-layered-panel">
          <div class="codex-layered-preview-wrap">
            <canvas id="codex-layered-preview" width="128" height="160"></canvas>
            <span class="codex-layered-preview-cap">現在の見た目</span>
          </div>
          <div class="codex-layered-controls">
            <div class="codex-layered-top-row">
              <div class="codex-summary" style="margin:0;">👗 図鑑: <strong>${unlockedCount}/${totalCount}</strong>（${pct}%）　✨ 重ね着解放: <strong>${layeredUnlockedCount}/${totalCount}</strong>　🧵 幻影の糸: <strong style="color:#e9d5ff;">${mirageThreads}</strong></div>
              <button id="btn-codex-clear-layered" class="pixel-btn tiny danger" ${activeLayeredCount === 0 ? "disabled" : ""}>✕ 重ね着をすべて解除</button>
            </div>
            <div class="codex-layered-hint">✨ Epic以上の入手（または仕立て昇格）後、「🧵 幻影の糸」を消費して重ね着を作成できます（入手難度が高い装備ほど必要数UP）</div>
            <div class="layered-slots-wrap">${layeredSlotsHtml}</div>
          </div>
        </div>
        ${sectionsHtml}
      `;
      this.elCodexBody.scrollTop = prevScrollTop;

      // 見た目プレビューを即時描画
      const previewCvs = document.getElementById("codex-layered-preview");
      if (previewCvs && spriteCache) {
        const pctx = previewCvs.getContext("2d");
        pctx.clearRect(0, 0, previewCvs.width, previewCvs.height);
        pctx.imageSmoothingEnabled = false;
        pctx.drawImage(spriteCache.frames.idle0, 0, 0, 128, 160);
        // 右手付近に武器プレビューも重ねる（武器個別持ち位置プロファイル反映）
        const curWeaponKey =
          (layered.weapon && typeof layered.weapon === "object" && layered.weapon.key) ||
          (state.equipped?.weapon ? getItemCodexKey(state.inventory?.find((i) => i.id === state.equipped.weapon) || { slot: "weapon", name: "" }) : null);
        const curWeaponEntry = (catalog.weapon || []).find((e) => e.key === curWeaponKey);
        const hold = getWeaponHoldProfile(curWeaponEntry || "sword");
        pctx.save();
        pctx.imageSmoothingEnabled = spriteCache.usingPng;
        pctx.translate(92, 106);
        pctx.rotate(0.22 + (hold.angleOffset || 0));
        const cwSize = 58 * hold.scale;
        pctx.drawImage(spriteCache.weaponCanvas, -cwSize * hold.anchorX, -cwSize * hold.anchorY, cwSize, cwSize);
        pctx.restore();
      }

      // 重ね着イベント接続
      document.getElementById("btn-codex-clear-layered")?.addEventListener("click", () => {
        this.cb.onClearAllLayered?.();
      });
      this.elCodexBody.querySelectorAll("[data-layer-hide]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = btn.dataset.layerHide;
          const isAlreadyHidden = layered[slot] === "__hide__";
          this.cb.onSetLayeredItem?.(slot, isAlreadyHidden ? null : "__hide__", 0);
        });
      });
      this.elCodexBody.querySelectorAll("[data-layer-reset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onSetLayeredItem?.(btn.dataset.layerReset, null, 0);
        });
      });
      this.elCodexBody.querySelectorAll("[data-layer-dye-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onSetLayeredDye?.(btn.dataset.layerDyeSlot, btn.dataset.layerDyeHex || null);
        });
      });
      this.elCodexBody.querySelectorAll("[data-swatch-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = btn.dataset.swatchSlot;
          const key = btn.dataset.swatchKey;
          const idx = Number(btn.dataset.swatchIdx) || 0;
          this.codexPaletteChoices[key] = idx;
          // 既にその装備を重ね着中なら即座に色も更新、未適用ならその色で重ね着適用
          this.cb.onSetLayeredItem?.(slot, key, idx);
        });
      });
      this.elCodexBody.querySelectorAll("[data-unlock-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onUnlockLayeredItem?.(btn.dataset.unlockSlot, btn.dataset.unlockKey);
        });
      });
      this.elCodexBody.querySelectorAll("[data-apply-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = btn.dataset.applySlot;
          const key = btn.dataset.applyKey;
          const palIdx = Number(btn.dataset.applyPal) || 0;
          const cur = layered[slot];
          const isSame = cur && typeof cur === "object" && cur.key === key;
          this.cb.onSetLayeredItem?.(slot, isSame ? null : key, palIdx);
        });
      });
    } else {
      const claimed = new Set(state.claimedAchievements || []);
      const disabledPassives = new Set(state.disabledAchievementPassives || []);
      const unlockedList = ACHIEVEMENTS.filter((a) => isAchievementUnlocked(a, state));
      const claimableList = unlockedList.filter((a) => !claimed.has(a.id));
      const enabledCount = unlockedList.filter((a) => !disabledPassives.has(a.id)).length;

      this.elCodexBody.innerHTML = "";

      const summaryBar = document.createElement("div");
      summaryBar.className = "ach-summary-bar";
      summaryBar.innerHTML = `
        <div class="ach-summary-text">
          🏆 解除済み: <strong>${unlockedList.length} / ${ACHIEVEMENTS.length}</strong>
          <span class="ach-summary-sep">｜</span>
          パッシブ有効: <strong>${enabledCount} / ${unlockedList.length}</strong>
        </div>
        <div class="ach-summary-actions">
          <button class="pixel-btn tiny primary" id="btn-ach-all-on" ${unlockedList.length === 0 || enabledCount === unlockedList.length ? "disabled" : ""}>すべてON</button>
          <button class="pixel-btn tiny" id="btn-ach-all-off" ${enabledCount === 0 ? "disabled" : ""}>すべてOFF</button>
        </div>
      `;
      summaryBar.querySelector("#btn-ach-all-on")?.addEventListener("click", () => {
        this.cb.onSetAllAchievementPassives?.(true);
      });
      summaryBar.querySelector("#btn-ach-all-off")?.addEventListener("click", () => {
        this.cb.onSetAllAchievementPassives?.(false);
      });
      this.elCodexBody.appendChild(summaryBar);

      const filterBar = document.createElement("div");
      filterBar.className = "ach-filter-bar";
      const filterDefs = [
        { id: "all", label: `すべて (${ACHIEVEMENTS.length})` },
        { id: "claimable", label: `未受取 (${claimableList.length})` },
        { id: "unlocked", label: `解除済 (${unlockedList.length})` },
        { id: "locked", label: `未解除 (${ACHIEVEMENTS.length - unlockedList.length})` },
      ];
      filterBar.innerHTML = filterDefs
        .map(
          (f) =>
            `<button class="filter-btn ${this.achFilter === f.id ? "active" : ""}" data-ach-filter="${f.id}">${f.label}</button>`
        )
        .join("");
      filterBar.querySelectorAll("[data-ach-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.achFilter = btn.dataset.achFilter;
          this.cb.onRenderCodex?.();
        });
      });
      this.elCodexBody.appendChild(filterBar);

      const visibleAchs = ACHIEVEMENTS.filter((ach) => {
        const unlocked = isAchievementUnlocked(ach, state);
        if (this.achFilter === "unlocked") return unlocked;
        if (this.achFilter === "locked") return !unlocked;
        if (this.achFilter === "claimable") return unlocked && !claimed.has(ach.id);
        return true;
      });

      if (visibleAchs.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-hint";
        empty.style.padding = "18px 0";
        empty.textContent = "該当する実績はありません";
        this.elCodexBody.appendChild(empty);
      }

      for (const ach of visibleAchs) {
        const unlocked = isAchievementUnlocked(ach, state);
        const isClaimed = claimed.has(ach.id);
        const isPassiveEnabled = unlocked && !disabledPassives.has(ach.id);
        const row = document.createElement("div");
        row.className = `ach-row ${unlocked ? "done" : ""} ${unlocked && !isPassiveEnabled ? "passive-off" : ""}`;
        const progText = ach.progress ? `（${ach.progress(state)}）` : "";
        const passiveClass = !unlocked ? "is-locked" : isPassiveEnabled ? "is-active" : "is-disabled";
        const passiveStatusText = !unlocked ? "未解除" : isPassiveEnabled ? "発動中" : "無効中";
        const passiveHtml = ach.passive
          ? `<div class="ach-passive-line ${passiveClass}">✦ パッシブ（${passiveStatusText}）: ${ach.passive.label}</div>`
          : "";

        const rewardHtml = isClaimed
          ? `<span class="pixel-btn tiny" style="opacity:0.6;pointer-events:none;">受取済</span>`
          : unlocked
            ? `<button class="pixel-btn small gold" data-claim="${ach.id}">🎁 +${ach.reward} G</button>`
            : `<span style="font-size:11px;color:#c8b6d9;">報酬 ${ach.reward}G</span>`;

        const toggleHtml =
          unlocked && ach.passive
            ? `<button class="pixel-btn tiny ach-toggle-btn ${isPassiveEnabled ? "primary" : ""}" data-toggle-passive="${ach.id}" title="この実績パッシブの有効・無効を切り替え">${isPassiveEnabled ? "✨ 有効" : "⏸ 無効"}</button>`
            : "";

        row.innerHTML = `
          <div class="ach-info">
            <div class="ach-title">${isClaimed ? "✅" : unlocked ? "🏆" : "⬜"} ${ach.title}</div>
            <div class="ach-desc">${ach.desc}${progText}</div>
            ${passiveHtml}
          </div>
          <div class="ach-actions">
            ${toggleHtml}
            ${rewardHtml}
          </div>
        `;
        row.querySelector("[data-claim]")?.addEventListener("click", () => this.cb.onClaimAchievement(ach.id));
        row.querySelector("[data-toggle-passive]")?.addEventListener("click", () => {
          this.cb.onToggleAchievementPassive?.(ach.id);
        });
        this.elCodexBody.appendChild(row);
      }
    }
  }
}
