// メインループ・状態管理（CAMP / BATTLE / LEVELUP / RESULT）・入力（キーボード＋バーチャルジョイスティック）

import { CharacterSpriteCache, onSpritesAssetsReady, HAIR_THEMES } from "./sprites.js?v=0.3.0";
import {
  SLOTS,
  EQUIPMENT_SERIES,
  SHOP_BOXES,
  createStarterInventory,
  cleanupLegacyDefaultArmor,
  getItemCodexKey,
  getItemCodexCatalog,
  getItemSeries,
  getActiveSeriesBonuses,
  getUpgradeCost,
  getTransferResultLevel,
  getMultiUpgradePlan,
  getNextRarity,
  getSynthesizeCost,
  getSynthesizeMaterials,
  applyItemSynthesize,
  getSellPrice,
  getRerollCost,
  getDyeCost,
  applyItemDye,
  rollCandidateRandomOps,
  rollLootItem,
  rollShopBoxItem,
  RARITIES,
  WEAPON_TYPES,
} from "./items.js?v=0.3.0";
import { Player, LEVELUP_UPGRADES } from "./player.js?v=0.3.0";
import { EnemyManager } from "./enemy.js?v=0.3.0";
import { ElementSystem } from "./elements.js?v=0.3.0";
import { STAGES, buildEffectiveStage, normalizeDifficulty, getLayeredThreadCost } from "./stages.js?v=0.3.0";
import { sound, getBattleBgmTrack } from "./audio.js?v=0.3.0";
import { loadSaveData, saveGameData, clearSaveData, exportSaveDataJson, parseAndValidateSaveData, PRESET_SLOT_COUNT, normalizePresets } from "./storage.js?v=0.3.0";
import { GameUI, ACHIEVEMENTS, isAchievementUnlocked, getActiveAchievementPassives, getUnlockedAchievementCount, isStageUnlocked, getHighestUnlockedStageIndex, getAllowedDifficultiesForStage, resolveStageDifficulty } from "./ui.js?v=0.3.0";

// ==================== アプリバージョン＆デバッグモード設定 ====================
export const APP_VERSION = "v0.3.0";
// 通常公開時は無効。URL末尾に ?debug=1 を付けてアクセスした場合のみデバッグ試着を有効化
export const DEBUG_MODE_ENABLED = new URLSearchParams(window.location.search).get("debug") === "1";

const DEBUG_SERIES = EQUIPMENT_SERIES;

// ==================== アプリ状態 ====================
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

let mode = "TITLE"; // TITLE | CAMP | BATTLE | LEVELUP | ELEMENT_UP | PAUSED | RESULT
let retreatReturnMode = null;
let appState = null;
let debugActive = false;
let debugState = null;
let debugSeriesColorIdx = 0;
let lastRandomSeriesId = null;
let currentStageIndex = 0;
let currentBattleStage = STAGES[0];

const spriteCache = new CharacterSpriteCache();
let player = null;
let enemyMgr = null;
let elementSys = null;
let pendingLevelUps = 0;
let pendingElementUps = 0;
let levelUpRerolls = 3;
let elementRerolls = 2;
let battleElapsed = 0;
let victoryDelayTimer = -1;
let screenShake = 0;
let hitStopTimer = 0;
let slowMoTimer = 0;
let bossFlashAlpha = 0;
let lastSeenBossKills = 0;
let animClock = 0;

// キーボード＆バーチャルジョイスティック入力
const keys = new Set();
const joystick = {
  active: false,
  pointerId: null,
  originX: 0,
  originY: 0,
  curX: 0,
  curY: 0,
  dx: 0,
  dy: 0,
  maxRadius: 48,
};

function registerDiscoveredItems(state, items) {
  if (!Array.isArray(state.discoveredItems)) state.discoveredItems = [];
  const set = new Set(state.discoveredItems);
  let changed = false;
  for (const it of items || []) {
    if (!it) continue;
    const key = getItemCodexKey(it);
    if (!set.has(key)) {
      set.add(key);
      state.discoveredItems.push(key);
      changed = true;
    }
  }
  return changed;
}

function registerEpicDiscoveredFromItems(state, items) {
  if (!Array.isArray(state.epicDiscoveredItems)) state.epicDiscoveredItems = [];
  const epicSet = new Set(state.epicDiscoveredItems);
  const unlockedSet = new Set(Array.isArray(state.unlockedLayeredItems) ? state.unlockedLayeredItems : []);
  const newlyEligible = [];
  for (const it of items || []) {
    if (!it || (it.rarity !== "epic" && it.rarity !== "legendary")) continue;
    const key = getItemCodexKey(it);
    if (!epicSet.has(key)) {
      epicSet.add(key);
      state.epicDiscoveredItems.push(key);
      if (!unlockedSet.has(key)) {
        newlyEligible.push(it.name);
      }
    }
  }
  return newlyEligible;
}

function getEpicDiscoveredKeySet(state = appState) {
  const set = new Set(Array.isArray(state?.epicDiscoveredItems) ? state.epicDiscoveredItems : []);
  for (const k of Array.isArray(state?.unlockedLayeredItems) ? state.unlockedLayeredItems : []) {
    if (k) set.add(k);
  }
  for (const it of state?.inventory || []) {
    if (it && (it.rarity === "epic" || it.rarity === "legendary")) {
      set.add(getItemCodexKey(it));
    }
  }
  return set;
}

function getUnlockedLayeredKeySet(state = appState) {
  return new Set(Array.isArray(state?.unlockedLayeredItems) ? state.unlockedLayeredItems : []);
}

function unlockLayeredWithThread(slot, entryKey) {
  if (DEBUG_MODE_ENABLED && debugActive) return;
  if (!SLOTS.includes(slot) || typeof entryKey !== "string") return;
  const discovered = getDiscoveredItemKeySet(appState);
  if (!discovered.has(entryKey)) return;
  const unlocked = getUnlockedLayeredKeySet(appState);
  if (unlocked.has(entryKey)) return;
  if (!getEpicDiscoveredKeySet(appState).has(entryKey)) {
    ui.showGlobalToast("🔒 Epic以上を入手（または仕立て昇格）すると、幻影の糸で重ね着を作成できます", "info");
    return;
  }

  const catalog = getItemCodexCatalog();
  const entry = (catalog[slot] || []).find((e) => e.key === entryKey);
  if (!entry) return;
  const series = getItemSeries(entry);
  const cost = getLayeredThreadCost(entry, series?.id || null);
  const have = appState.mirageThreads || 0;
  if (have < cost) {
    ui.showGlobalToast(`🧵 幻影の糸が不足しています（必要: ${cost} / 所持: ${have}）`, "info");
    return;
  }

  ui.openConfirmModal({
    title: "🧵 重ね着作成の確認",
    message: `「${entry.name}」の重ね着を作成しますか？`,
    note: `🧵 幻影の糸を ${cost} 個消費します（所持: ${have} → ${have - cost}）`,
    confirmLabel: `🧵 糸×${cost} で作成`,
    onConfirm: () => {
      if ((appState.mirageThreads || 0) < cost) return;
      if (!Array.isArray(appState.unlockedLayeredItems)) appState.unlockedLayeredItems = [];
      if (appState.unlockedLayeredItems.includes(entryKey)) return;
      appState.mirageThreads -= cost;
      appState.unlockedLayeredItems.push(entryKey);
      sound.playChest();
      persist();
      renderActiveCamp();
      if (ui.isPhotoModalOpen()) {
      e.preventDefault();
      ui.closePhotoModal();
      return;
    }
    if (ui.isCodexModalOpen()) {
        ui.renderCodex(appState, spriteCache);
      }
      ui.showGlobalToast(`✨ 「${entry.name}」の重ね着を作成しました！`);
    },
  });
}

// ==================== セーブ・装備ヘルパー ====================
function initAppState() {
  const loaded = loadSaveData();
  if (loaded) {
    appState = {
      gold: loaded.gold ?? 50,
      unlockedStageIndex: Math.min(STAGES.length - 1, loaded.unlockedStageIndex ?? 0),
      lastStageIndex: Math.min(
        STAGES.length - 1,
        Math.min(loaded.unlockedStageIndex ?? 0, loaded.lastStageIndex ?? loaded.unlockedStageIndex ?? 0)
      ),
      clearedStages: Array.isArray(loaded.clearedStages) ? loaded.clearedStages : [],
      equipped: loaded.equipped || {},
      inventory: loaded.inventory || [],
      hairTheme: loaded.hairTheme || "sakura",
      presets: normalizePresets(loaded.presets),
      discoveredElements: Array.isArray(loaded.discoveredElements) ? loaded.discoveredElements : [],
      discoveredItems: Array.isArray(loaded.discoveredItems) ? loaded.discoveredItems : [],
      mirageThreads: Math.max(0, Math.floor(Number(loaded.mirageThreads) || 0)),
      epicDiscoveredItems: Array.isArray(loaded.epicDiscoveredItems) ? [...loaded.epicDiscoveredItems] : [],
      unlockedLayeredItems: Array.isArray(loaded.unlockedLayeredItems) ? [...loaded.unlockedLayeredItems] : [],
      layered: normalizeLayeredMap(loaded.layered),
      career: {
        totalKills: loaded.career?.totalKills || 0,
        bossKills: loaded.career?.bossKills || 0,
        maxUpgrade: loaded.career?.maxUpgrade || 0,
        endlessBestSec: loaded.career?.endlessBestSec || 0,
        endlessBestByStage:
          loaded.career?.endlessBestByStage && typeof loaded.career.endlessBestByStage === "object"
            ? { ...loaded.career.endlessBestByStage }
            : {},
        justDodgeCount: loaded.career?.justDodgeCount || 0,
        enragedBossKills: loaded.career?.enragedBossKills || 0,
        shopBuys: loaded.career?.shopBuys || 0,
        battlesPlayed: loaded.career?.battlesPlayed || 0,
        maxBattleLevel: loaded.career?.maxBattleLevel || 0,
        weaponTypesUsed: Array.isArray(loaded.career?.weaponTypesUsed) ? loaded.career.weaponTypesUsed : [],
        usedHairThemes: Array.isArray(loaded.career?.usedHairThemes) && loaded.career.usedHairThemes.length > 0
          ? loaded.career.usedHairThemes
          : [loaded.hairTheme || "sakura"],
        rerollCount: loaded.career?.rerollCount || 0,
        totalUpgrades: loaded.career?.totalUpgrades || 0,
        totalSells: loaded.career?.totalSells || 0,
        maxGoldHeld: Math.max(loaded.gold ?? 50, loaded.career?.maxGoldHeld || 0),
        seriesSetAchieved: Boolean(loaded.career?.seriesSetAchieved),
        usedLayered: Boolean(loaded.career?.usedLayered),
        fullLayeredAchieved: Boolean(loaded.career?.fullLayeredAchieved),
      },
      claimedAchievements: Array.isArray(loaded.claimedAchievements) ? loaded.claimedAchievements : [],
      disabledAchievementPassives: Array.isArray(loaded.disabledAchievementPassives)
        ? loaded.disabledAchievementPassives.filter((id) => typeof id === "string")
        : [],
      muted: Boolean(loaded.muted),
      bgmEnabled: loaded.bgmEnabled ?? true,
      bgmVolume: typeof loaded.bgmVolume === "number" && Number.isFinite(loaded.bgmVolume) ? Math.max(0, Math.min(1, loaded.bgmVolume)) : 1,
      seVolume: typeof loaded.seVolume === "number" && Number.isFinite(loaded.seVolume) ? Math.max(0, Math.min(1, loaded.seVolume)) : 1,
      showReachCircle: loaded.showReachCircle ?? true,
      difficulty: normalizeDifficulty(loaded.difficulty ?? loaded.hardMode),
      hardMode: normalizeDifficulty(loaded.difficulty ?? loaded.hardMode) === "hard",
      clearedHardStages: Array.isArray(loaded.clearedHardStages) ? loaded.clearedHardStages : [],
    };
    const cleanedLegacy = cleanupLegacyDefaultArmor(appState);
    const invIds = new Set(appState.inventory.map((i) => i.id));
    let repairedEquipped = false;
    for (const slot of SLOTS) {
      if (appState.equipped[slot] && !invIds.has(appState.equipped[slot])) {
        appState.equipped[slot] = null;
        repairedEquipped = true;
      }
    }
    if (!appState.equipped.weapon) {
      let weapon = appState.inventory.find((i) => i.slot === "weapon");
      if (!weapon) {
        const starter = createStarterInventory();
        weapon = starter.inventory.find((i) => i.slot === "weapon");
        if (weapon) appState.inventory.push(weapon);
      }
      if (weapon) {
        appState.equipped.weapon = weapon.id;
        repairedEquipped = true;
      }
    }
    const addedDiscovered = registerDiscoveredItems(appState, appState.inventory);
    // 既存セーブ保護：所持中のEpic以上は作成権利のみ登録、既に重ね着設定済みのアイテムのみ解放済みへ保護移行
    const addedEpicFromInv = registerEpicDiscoveredFromItems(appState, appState.inventory).length > 0;
    let addedLayeredFromEq = false;
    const ulSet = new Set(appState.unlockedLayeredItems);
    const epSet = new Set(appState.epicDiscoveredItems);
    for (const slot of SLOTS) {
      const l = appState.layered?.[slot];
      if (l && typeof l === "object" && l.key) {
        if (!ulSet.has(l.key)) {
          ulSet.add(l.key);
          appState.unlockedLayeredItems.push(l.key);
          addedLayeredFromEq = true;
        }
        if (!epSet.has(l.key)) {
          epSet.add(l.key);
          appState.epicDiscoveredItems.push(l.key);
          addedLayeredFromEq = true;
        }
      }
    }
    if (cleanedLegacy || addedDiscovered || repairedEquipped || addedEpicFromInv || addedLayeredFromEq) {
      persist();
    }
    appState.unlockedStageIndex = getHighestUnlockedStageIndex(appState);
    if (!isStageUnlocked(appState.lastStageIndex, appState)) {
      appState.lastStageIndex = appState.unlockedStageIndex;
    }
  } else {
    const starter = createStarterInventory();
    appState = {
      gold: 60,
      unlockedStageIndex: 0,
      lastStageIndex: 0,
      clearedStages: [],
      equipped: starter.equipped,
      inventory: starter.inventory,
      hairTheme: "sakura",
      presets: normalizePresets(null),
      discoveredElements: [],
      discoveredItems: [],
      mirageThreads: 0,
      epicDiscoveredItems: [],
      unlockedLayeredItems: [],
      layered: normalizeLayeredMap(null),
      career: {
        totalKills: 0,
        bossKills: 0,
        maxUpgrade: 0,
        endlessBestSec: 0,
        endlessBestByStage: {},
        justDodgeCount: 0,
        enragedBossKills: 0,
        shopBuys: 0,
        battlesPlayed: 0,
        maxBattleLevel: 0,
        weaponTypesUsed: [],
        usedHairThemes: ["sakura"],
        rerollCount: 0,
        totalUpgrades: 0,
        totalSells: 0,
        maxGoldHeld: 60,
        seriesSetAchieved: false,
        usedLayered: false,
        fullLayeredAchieved: false,
      },
      claimedAchievements: [],
      disabledAchievementPassives: [],
      muted: false,
      bgmEnabled: true,
      bgmVolume: 1,
      seVolume: 1,
      showReachCircle: true,
      difficulty: "normal",
      hardMode: false,
      clearedHardStages: [],
    };
    registerDiscoveredItems(appState, appState.inventory);
  }
  sound.setMuted(appState.muted);
  sound.setBgmEnabled(appState.bgmEnabled);
  sound.setBgmVolume(appState.bgmVolume);
  sound.setSeVolume(appState.seVolume);
  rebuildPlayerSprite();
}

function getActiveState() {
  return DEBUG_MODE_ENABLED && debugActive && debugState ? debugState : appState;
}

function buildDebugState() {
  const catalog = getItemCodexCatalog();
  const inventory = [];
  for (const slot of SLOTS) {
    (catalog[slot] || []).forEach((entry, entryIdx) => {
      const pals = entry.palettes && entry.palettes.length > 0 ? entry.palettes : [entry.palette];
      pals.forEach((pal, palIdx) => {
        const wt = entry.weaponType ? WEAPON_TYPES[entry.weaponType] : null;
        const baseStats = wt ? { atk: wt.baseAtk, critRate: wt.critRate } : { ...(entry.baseStats || {}) };
        inventory.push({
          id: `dbg_${slot}_${entryIdx}_${entry.spriteId}_${palIdx}`,
          slot,
          name: pals.length > 1 ? `${entry.name}（色${palIdx + 1}）` : entry.name,
          spriteId: entry.spriteId,
          weaponType: entry.weaponType || null,
          palette: { ...pal },
          paletteIndex: palIdx,
          rarity: "rare",
          level: 0,
          locked: false,
          baseStats,
          randomOps: [],
          isDebug: true,
        });
      });
    });
  }

  // 現在の装備に近い初期装備をデバッグインベントリから引き継ぐ
  const curEqMap = getEquippedItemsMap(appState);
  const equipped = { weapon: null, head: null, body: null, arms: null, waist: null, feet: null };
  for (const slot of SLOTS) {
    const cur = curEqMap[slot];
    if (cur) {
      const match =
        inventory.find((i) => i.slot === slot && i.spriteId === cur.spriteId && i.palette?.["1"] === cur.palette?.["1"]) ||
        inventory.find((i) => i.slot === slot && i.spriteId === cur.spriteId);
      if (match) equipped[slot] = match.id;
    }
  }
  if (!equipped.weapon) {
    const firstWeapon = inventory.find((i) => i.slot === "weapon");
    if (firstWeapon) equipped.weapon = firstWeapon.id;
  }

  return {
    ...appState,
    unlockedStageIndex: STAGES.length - 1,
    equipped,
    inventory,
    hairTheme: appState.hairTheme || "sakura",
  };
}

function normalizeLayeredMap(raw) {
  const out = { weapon: null, head: null, body: null, arms: null, waist: null, feet: null };
  if (!raw || typeof raw !== "object") return out;
  for (const slot of SLOTS) {
    const v = raw[slot];
    if (v === "__hide__" && slot !== "weapon") {
      out[slot] = "__hide__";
    } else if (v && typeof v === "object" && typeof v.key === "string") {
      const dyedHex =
        typeof v.dyedHex === "string" && /^#[0-9a-fA-F]{6}$/.test(v.dyedHex) ? v.dyedHex : null;
      out[slot] = dyedHex
        ? { key: v.key, paletteIndex: Number(v.paletteIndex) || 0, dyedHex }
        : { key: v.key, paletteIndex: Number(v.paletteIndex) || 0 };
    }
  }
  return out;
}

function getDiscoveredItemKeySet(state = appState) {
  const set = new Set(state.discoveredItems || []);
  for (const it of state.inventory || []) {
    if (it) set.add(getItemCodexKey(it));
  }
  return set;
}

// 見た目描画用の装備マップを返す（通常モード時は図鑑登録済みの重ね着設定を優先反映、ステータスは実装備のまま）
function getVisualItemsMap(state = getActiveState()) {
  const realMap = getEquippedItemsMap(state);
  if (DEBUG_MODE_ENABLED && debugActive) return realMap;

  const layered = state.layered || {};
  const unlockedLayered = getUnlockedLayeredKeySet(state);
  const catalog = getItemCodexCatalog();
  const visual = { ...realMap };

  for (const slot of SLOTS) {
    const setting = layered[slot];
    if (!setting) continue;
    if (setting === "__hide__" && slot !== "weapon") {
      visual[slot] = null;
      continue;
    }
    if (typeof setting === "object" && setting.key && unlockedLayered.has(setting.key)) {
      const entry = (catalog[slot] || []).find((e) => e.key === setting.key);
      if (entry) {
        const pals = entry.palettes && entry.palettes.length > 0 ? entry.palettes : [entry.palette];
        const pal = pals[(setting.paletteIndex || 0) % pals.length] || entry.palette;
        const resolvedPal = setting.dyedHex ? { ...pal, "1": setting.dyedHex } : { ...pal };
        visual[slot] = {
          slot,
          name: entry.name,
          spriteId: entry.spriteId,
          weaponType: entry.weaponType || null,
          palette: resolvedPal,
        };
      }
    }
  }
  return visual;
}

function getEquippedItemsMap(state = getActiveState()) {
  const map = {};
  for (const [slot, id] of Object.entries(state.equipped)) {
    map[slot] = state.inventory.find((i) => i.id === id) || null;
  }
  return map;
}

function rebuildPlayerSprite() {
  const st = getActiveState();
  spriteCache.rebuild(getVisualItemsMap(st), st.hairTheme || "sakura");
}

function renderActiveCamp() {
  const st = getActiveState();
  ui.setDebugModeUI(DEBUG_MODE_ENABLED, debugActive, DEBUG_SERIES);
  ui.renderCamp(st, getEquippedItemsMap(st), {
    debugActive: DEBUG_MODE_ENABLED && debugActive,
    visualItems: getVisualItemsMap(st),
  });
}

function syncAchievementCareerFlags() {
  if (!appState?.career) return false;
  let changed = false;
  if ((appState.gold || 0) > (appState.career.maxGoldHeld || 0)) {
    appState.career.maxGoldHeld = appState.gold;
    changed = true;
  }
  if (!appState.career.seriesSetAchieved) {
    if (getActiveSeriesBonuses(getEquippedItemsMap(appState)).some((e) => e.count >= 4)) {
      appState.career.seriesSetAchieved = true;
      changed = true;
    }
  }
  const layeredCount = SLOTS.filter((s) => Boolean(appState.layered?.[s])).length;
  if (!appState.career.usedLayered && layeredCount >= 1) {
    appState.career.usedLayered = true;
    changed = true;
  }
  if (!appState.career.fullLayeredAchieved && layeredCount >= 5) {
    appState.career.fullLayeredAchieved = true;
    changed = true;
  }
  const computedUnlocked = getHighestUnlockedStageIndex(appState);
  if (appState.unlockedStageIndex !== computedUnlocked) {
    appState.unlockedStageIndex = computedUnlocked;
    changed = true;
  }
  return changed;
}

let lastSaveWarnAt = 0;

function saveWithWarning(state) {
  const res = saveGameData(state);
  if (!res?.ok) {
    const now = Date.now();
    if (now - lastSaveWarnAt > 5000) {
      lastSaveWarnAt = now;
      ui?.showGlobalToast?.("⚠️ セーブに失敗しました（容量超過またはプライベートモード）", "error");
    }
  }
}

function persist() {
  if (DEBUG_MODE_ENABLED && debugActive) return;
  syncAchievementCareerFlags();
  saveWithWarning(appState);
}

// ==================== UI初期化＆コールバック ====================
const ui = new GameUI({
  onRefreshCamp: () => {
    renderActiveCamp();
  },
  onToggleDebugMode: () => {
    if (!DEBUG_MODE_ENABLED) return;
    debugActive = !debugActive;
    if (debugActive) {
      debugState = buildDebugState();
      debugSeriesColorIdx = 0;
    } else {
      debugState = null;
    }
    sound.playEquip();
    rebuildPlayerSprite();
    renderActiveCamp();
  },
  onDebugApplySeries: (seriesId, cycleColor = false) => {
    if (!DEBUG_MODE_ENABLED || !debugActive || !debugState) return;
    const series = DEBUG_SERIES.find((s) => s.id === seriesId);
    if (!series) return;
    if (cycleColor) {
      debugSeriesColorIdx += 1;
    } else {
      debugSeriesColorIdx = 0;
    }
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      const spriteId = series.parts[slot];
      if (!spriteId) {
        debugState.equipped[slot] = null;
        continue;
      }
      const candidates = debugState.inventory.filter((i) => i.slot === slot && i.spriteId === spriteId);
      if (candidates.length > 0) {
        const chosen = candidates[debugSeriesColorIdx % candidates.length];
        debugState.equipped[slot] = chosen.id;
      }
    }
    sound.playEquip();
    rebuildPlayerSprite();
    renderActiveCamp();
  },
  onDebugUnequipAll: () => {
    if (!DEBUG_MODE_ENABLED || !debugActive || !debugState) return;
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      debugState.equipped[slot] = null;
    }
    sound.playEquip();
    rebuildPlayerSprite();
    renderActiveCamp();
  },
  onEquipItem: (itemId) => {
    const st = getActiveState();
    const item = st.inventory.find((i) => i.id === itemId);
    if (!item) return;
    st.equipped[item.slot] = item.id;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onUnequipItem: (slot) => {
    if (!slot || slot === "weapon") return;
    const st = getActiveState();
    st.equipped[slot] = null;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onUpgradeItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const cost = getUpgradeCost(item);
    if (appState.gold < cost) return;
    appState.gold -= cost;
    item.level = (item.level || 0) + 1;
    appState.career.maxUpgrade = Math.max(appState.career.maxUpgrade || 0, item.level);
    appState.career.totalUpgrades = (appState.career.totalUpgrades || 0) + 1;
    sound.playUpgrade();
    persist();
    renderActiveCamp();
  },
  onUpgradeItemMulti: (itemId, maxSteps = 5) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const plan = getMultiUpgradePlan(item, appState.gold, maxSteps);
    if (plan.steps <= 0) return;
    appState.gold -= plan.totalCost;
    item.level = (item.level || 0) + plan.steps;
    appState.career.maxUpgrade = Math.max(appState.career.maxUpgrade || 0, item.level);
    appState.career.totalUpgrades = (appState.career.totalUpgrades || 0) + plan.steps;
    sound.playUpgrade();
    persist();
    renderActiveCamp();
    ui.showGlobalToast(`🔨 ${item.name} を +${item.level} まで連続強化しました！`);
  },
  onTransferUpgrade: (fromItemId, toItemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const fromItem = appState.inventory.find((i) => i.id === fromItemId);
    const toItem = appState.inventory.find((i) => i.id === toItemId);
    const nextLv = getTransferResultLevel(fromItem, toItem);
    if (!fromItem || !toItem || nextLv <= 0) return;
    const fromLv = fromItem.level || 0;
    const toLv = toItem.level || 0;
    ui.openConfirmModal({
      title: "🔁 強化引き継ぎの確認",
      message: `${fromItem.name}（+${fromLv}）の強化値を ${toItem.name}（+${toLv} → +${nextLv}）へ引き継ぎますか？`,
      note: "※ 元装備は消滅せず +0 で残ります。手数料は無料（0 G）です。",
      confirmLabel: `🔁 +${nextLv} へ引き継ぐ`,
      onConfirm: () => {
        const latestNextLv = getTransferResultLevel(fromItem, toItem);
        if (latestNextLv <= 0) return;
        toItem.level = latestNextLv;
        fromItem.level = 0;
        appState.career.maxUpgrade = Math.max(appState.career.maxUpgrade || 0, toItem.level);
        sound.playUpgrade();
        persist();
        renderActiveCamp();
        ui.showGlobalToast(`🔁 ${toItem.name} が +${toItem.level} になりました！`);
      },
    });
  },
  onSynthesizeItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    const nextId = getNextRarity(item?.rarity);
    if (!item || !nextId) return;
    const materials = getSynthesizeMaterials(item, appState.inventory, appState.equipped);
    const cost = getSynthesizeCost(item);
    if (materials.length < 2 || appState.gold < cost) return;
    const nextRar = RARITIES[nextId];
    const consumed = materials.slice(0, 2);
    ui.openConfirmModal({
      title: "🧵 仕立て（レアリティ昇格）",
      message: `${item.name} を ${RARITIES[item.rarity].label} → ${nextRar.label} へ昇格しますか？`,
      note: `※ 同種・同レアの未装備/未ロック素材 2個 と ${cost} G を消費します。強化値(+${item.level || 0})・染色・既存OPは維持されます。`,
      confirmLabel: `🧵 ${nextRar.label}へ昇格`,
      onConfirm: () => {
        const latestMats = getSynthesizeMaterials(item, appState.inventory, appState.equipped);
        if (latestMats.length < 2 || appState.gold < cost) return;
        const removeIds = new Set(latestMats.slice(0, 2).map((m) => m.id));
        if (!applyItemSynthesize(item)) return;
        appState.inventory = appState.inventory.filter((it) => !removeIds.has(it.id));
        appState.gold -= cost;
        const newlyEligible = registerEpicDiscoveredFromItems(appState, [item]);
        sound.playChest();
        persist();
        renderActiveCamp();
        ui.showGlobalToast(
          newlyEligible.length > 0
            ? `🧵 ${item.name} が ${nextRar.label} に昇格！ 重ね着の作成が可能になりました！`
            : `🧵 ${item.name} が ${nextRar.label} に昇格しました！`
        );
      },
    });
  },
  onRerollItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item || item.pendingRandomOps) return;
    const cost = getRerollCost(item);
    if (appState.gold < cost) return;
    const candidate = rollCandidateRandomOps(item);
    if (!candidate) return;
    appState.gold -= cost;
    item.pendingRandomOps = candidate;
    appState.career.rerollCount = (appState.career.rerollCount || 0) + 1;
    sound.playUpgrade();
    persist();
    renderActiveCamp();
  },
  onResolveReroll: (itemId, accept) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item || !item.pendingRandomOps) return;
    if (accept) {
      item.randomOps = item.pendingRandomOps;
      sound.playUpgrade();
    } else {
      sound.playEquip();
    }
    delete item.pendingRandomOps;
    persist();
    renderActiveCamp();
  },
  onDyeItem: (itemId, hex) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const cost = hex ? getDyeCost(item) : 0;
    if (cost > 0 && appState.gold < cost) return;
    if (!applyItemDye(item, hex)) return;
    if (cost > 0) appState.gold -= cost;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onLayeredFromItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const key = getItemCodexKey(item);
    registerDiscoveredItems(appState, [item]);
    if (!getUnlockedLayeredKeySet(appState).has(key)) {
      unlockLayeredWithThread(item.slot, key);
      return;
    }
    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    const cur = appState.layered[item.slot];
    if (cur && typeof cur === "object" && cur.key === key) {
      appState.layered[item.slot] = null;
      ui.showGlobalToast(`✨ ${item.name} の重ね着を解除しました`);
    } else {
      const catalog = getItemCodexCatalog();
      const entry = (catalog[item.slot] || []).find((e) => e.key === key);
      let palIdx = 0;
      const baseColor = item.originalPalette?.["1"] || item.palette?.["1"];
      if (entry?.palettes && baseColor) {
        const foundIdx = entry.palettes.findIndex((p) => p?.["1"] === baseColor);
        if (foundIdx >= 0) palIdx = foundIdx;
      }
      const nextLayer = { key, paletteIndex: palIdx };
      if (item.dyedHex && /^#[0-9a-fA-F]{6}$/.test(item.dyedHex)) {
        nextLayer.dyedHex = item.dyedHex;
      }
      appState.layered[item.slot] = nextLayer;
      appState.career.usedLayered = true;
      ui.showGlobalToast(`✨ ${item.name} を重ね着に設定しました`);
    }
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onLayeredSeriesFromItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    const series = getItemSeries(item);
    if (!series) return;
    const unlockedLayered = getUnlockedLayeredKeySet(appState);
    const catalog = getItemCodexCatalog();
    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    let applied = 0;
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      const spriteId = series.parts[slot];
      if (!spriteId) continue;
      const entry = (catalog[slot] || []).find((e) => e.spriteId === spriteId && unlockedLayered.has(e.key));
      if (entry) {
        appState.layered[slot] = { key: entry.key, paletteIndex: 0 };
        applied += 1;
      }
    }
    if (applied > 0) {
      appState.career.usedLayered = true;
      sound.playUpgrade();
      rebuildPlayerSprite();
      persist();
      renderActiveCamp();
      ui.showGlobalToast(`👗 ${series.name}（${applied}部位）を一括重ね着しました！`);
    }
  },
  onRandomCoord: () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const theme = pick(HAIR_THEMES);
    if (DEBUG_MODE_ENABLED && debugActive && debugState) {
      debugState.hairTheme = theme.id;
      for (const slot of ["head", "body", "arms", "waist", "feet"]) {
        const list = debugState.inventory.filter((i) => i.slot === slot);
        debugState.equipped[slot] = list.length > 0 ? pick(list).id : null;
      }
      sound.playEquip();
      rebuildPlayerSprite();
      renderActiveCamp();
      ui.showGlobalToast("🎲 おまかせ試着コーデを適用しました！");
      return;
    }
    appState.hairTheme = theme.id;
    if (!Array.isArray(appState.career.usedHairThemes)) appState.career.usedHairThemes = [];
    if (!appState.career.usedHairThemes.includes(theme.id)) {
      appState.career.usedHairThemes.push(theme.id);
    }
    const unlockedLayered = getUnlockedLayeredKeySet(appState);
    const catalog = getItemCodexCatalog();
    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    let count = 0;
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      const candidates = (catalog[slot] || []).filter((e) => unlockedLayered.has(e.key));
      if (candidates.length > 0) {
        const entry = pick(candidates);
        const palCount = entry.palettes?.length || 1;
        appState.layered[slot] = { key: entry.key, paletteIndex: Math.floor(Math.random() * palCount) };
        count += 1;
      }
    }
    if (count > 0) appState.career.usedLayered = true;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
    ui.showGlobalToast(
      count > 0
        ? `🎲 おまかせコーデ（髪色: ${theme.name}）を適用しました！`
        : `🎲 髪色を ${theme.name} に変更しました！（重ね着解放すると衣装も自動選択されます）`
    );
  },
  onRandomSeriesCoord: () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    if (DEBUG_MODE_ENABLED && debugActive && debugState) {
      const candidates =
        EQUIPMENT_SERIES.length > 1
          ? EQUIPMENT_SERIES.filter((s) => s.id !== lastRandomSeriesId)
          : EQUIPMENT_SERIES;
      const series = pick(candidates);
      lastRandomSeriesId = series.id;
      const colorIdx = Math.floor(Math.random() * 8);
      for (const slot of ["head", "body", "arms", "waist", "feet"]) {
        const spriteId = series.parts[slot];
        if (!spriteId) {
          debugState.equipped[slot] = null;
          continue;
        }
        const matches = debugState.inventory.filter((i) => i.slot === slot && i.spriteId === spriteId);
        debugState.equipped[slot] = matches.length > 0 ? matches[colorIdx % matches.length].id : null;
      }
      sound.playEquip();
      rebuildPlayerSprite();
      renderActiveCamp();
      ui.showGlobalToast(`👗 シリーズ試着: ${series.name}！`);
      return;
    }

    const unlockedLayered = getUnlockedLayeredKeySet(appState);
    const catalog = getItemCodexCatalog();
    const seriesPools = [];
    for (const series of EQUIPMENT_SERIES) {
      const entries = [];
      for (const slot of ["head", "body", "arms", "waist", "feet"]) {
        const spriteId = series.parts[slot];
        if (!spriteId) continue;
        const found = (catalog[slot] || []).find((e) => e.spriteId === spriteId && unlockedLayered.has(e.key));
        if (found) entries.push({ slot, entry: found });
      }
      if (entries.length > 0) seriesPools.push({ series, entries });
    }
    const multiPools = seriesPools.filter((p) => p.entries.length >= 2);
    const pool = multiPools.length > 0 ? multiPools : seriesPools;
    if (pool.length === 0) {
      ui.showGlobalToast("🧵 解放済みの重ね着シリーズがまだありません（図鑑から解放してください）", "info");
      return;
    }
    const selectable = pool.length > 1 ? pool.filter((p) => p.series.id !== lastRandomSeriesId) : pool;
    const chosen = pick(selectable);
    lastRandomSeriesId = chosen.series.id;

    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    for (const slot of ["head", "body", "arms", "waist", "feet"]) {
      appState.layered[slot] = null;
    }
    for (const { slot, entry } of chosen.entries) {
      const palCount = entry.palettes?.length || 1;
      appState.layered[slot] = { key: entry.key, paletteIndex: Math.floor(Math.random() * palCount) };
    }
    appState.career.usedLayered = true;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
    ui.showGlobalToast(`👗 シリーズおまかせ: ${chosen.series.name}（${chosen.entries.length}部位）を適用しました！`);
  },
  onMarkItemSeen: (itemId) => {
    const st = getActiveState();
    const item = st.inventory.find((i) => i.id === itemId);
    if (item && item.isNew) {
      delete item.isNew;
    }
  },
  onSelectStage: (stageIndex) => {
    if (DEBUG_MODE_ENABLED && debugActive) {
      renderActiveCamp();
      return;
    }
    const idx = Math.max(0, Math.min(STAGES.length - 1, Number(stageIndex) || 0));
    if (!isStageUnlocked(idx, appState)) return;
    appState.lastStageIndex = idx;
    const resolved = resolveStageDifficulty(idx, appState, false);
    appState.difficulty = resolved;
    appState.hardMode = resolved === "hard";
    persist();
    renderActiveCamp();
  },
  onToggleHardMode: (stageIndex) => {
    const isDbg = DEBUG_MODE_ENABLED && debugActive;
    const st = getActiveState();
    const idx = typeof stageIndex === "number" ? stageIndex : (st.lastStageIndex || 0);
    const allowed = getAllowedDifficultiesForStage(idx, st, isDbg);
    if (allowed.length <= 1) return;
    const cur = resolveStageDifficulty(idx, st, isDbg);
    const next = allowed[(allowed.indexOf(cur) + 1) % allowed.length];
    st.difficulty = next;
    st.hardMode = next === "hard";
    sound.playEquip();
    persist();
    renderActiveCamp();
  },
  onSelectHairTheme: (themeId) => {
    const st = getActiveState();
    st.hairTheme = themeId;
    if (!(DEBUG_MODE_ENABLED && debugActive)) {
      if (!Array.isArray(appState.career.usedHairThemes)) appState.career.usedHairThemes = [];
      if (!appState.career.usedHairThemes.includes(themeId)) {
        appState.career.usedHairThemes.push(themeId);
      }
    }
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onSavePreset: (idx) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    if (typeof idx !== "number" || idx < 0 || idx >= PRESET_SLOT_COUNT) return;
    appState.presets = normalizePresets(appState.presets);
    const prevName = appState.presets[idx]?.name;
    const nextPreset = {
      equipped: { ...appState.equipped },
      layered: normalizeLayeredMap(appState.layered),
      hairTheme: appState.hairTheme || "sakura",
    };
    if (prevName) nextPreset.name = prevName;
    appState.presets[idx] = nextPreset;
    sound.playUpgrade();
    persist();
    renderActiveCamp();
    ui.showGlobalToast(`💾 ${prevName ? `「${prevName}」` : `コーデ${idx + 1}`} に保存しました！`);
  },
  onLoadPreset: (idx, opts = {}) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const preset = appState.presets?.[idx];
    if (!preset) return;
    const visualOnly = Boolean(opts?.visualOnly);
    if (!visualOnly) {
      const invIds = new Set(appState.inventory.map((i) => i.id));
      for (const [slot, id] of Object.entries(preset.equipped || {})) {
        if (id === null && slot !== "weapon") {
          appState.equipped[slot] = null;
        } else if (invIds.has(id)) {
          appState.equipped[slot] = id;
        }
      }
    }
    if (preset.layered) {
      appState.layered = normalizeLayeredMap(preset.layered);
    }
    if (preset.hairTheme) appState.hairTheme = preset.hairTheme;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
    const label = preset.name ? `「${preset.name}」` : `コーデ${idx + 1}`;
    ui.showGlobalToast(
      visualOnly
        ? `✨ ${label} の見た目（重ね着・髪色）だけ適用しました！`
        : `👗 ${label} に着替えました！`
    );
  },
  onRenamePreset: (idx) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const preset = appState.presets?.[idx];
    if (!preset) return;
    ui.openPresetRenameModal({
      idx,
      currentName: preset.name || "",
      onConfirm: (input) => {
        const trimmed = String(input || "").trim().slice(0, 16);
        if (trimmed) {
          preset.name = trimmed;
          ui.showGlobalToast(`✏️ コーデ${idx + 1} の名前を「${trimmed}」に変更しました`);
        } else {
          delete preset.name;
          ui.showGlobalToast(`✏️ コーデ${idx + 1} の名前をデフォルトに戻しました`, "info");
        }
        sound.playEquip();
        persist();
        renderActiveCamp();
      },
    });
  },
  onDeletePreset: (idx) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const preset = appState.presets?.[idx];
    if (!preset) return;
    const label = preset.name ? `「${preset.name}」` : `コーデ${idx + 1}`;
    appState.presets[idx] = null;
    sound.playEquip();
    persist();
    renderActiveCamp();
    ui.showGlobalToast(`🗑 ${label} を削除しました`, "info");
  },
  onOpenCodex: (initialTab = null) => {
    if (initialTab) ui.setCodexTab(initialTab);
    ui.renderCodex(appState, spriteCache);
  },
  onRenderCodex: () => {
    ui.renderCodex(appState, spriteCache);
  },
  onUnlockLayeredItem: (slot, entryKey) => {
    unlockLayeredWithThread(slot, entryKey);
  },
  onSetLayeredItem: (slot, entryKey, paletteIndex = 0) => {
    if (!SLOTS.includes(slot)) return;
    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    if (entryKey === null) {
      appState.layered[slot] = null;
    } else if (entryKey === "__hide__" && slot !== "weapon") {
      appState.layered[slot] = "__hide__";
      appState.career.usedLayered = true;
    } else {
      const unlockedLayered = getUnlockedLayeredKeySet(appState);
      if (!unlockedLayered.has(entryKey)) return;
      appState.layered[slot] = { key: entryKey, paletteIndex: Number(paletteIndex) || 0, dyedHex: null };
      appState.career.usedLayered = true;
    }
    sound.playEquip();
    rebuildPlayerSprite();
    saveWithWarning(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onSetLayeredDye: (slot, hex) => {
    if (!SLOTS.includes(slot)) return;
    const cur = appState.layered?.[slot];
    if (!cur || typeof cur !== "object" || typeof cur.key !== "string") return;
    const validHex = typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : null;
    appState.layered[slot] = validHex
      ? { ...cur, dyedHex: validHex }
      : { key: cur.key, paletteIndex: Number(cur.paletteIndex) || 0 };
    sound.playEquip();
    rebuildPlayerSprite();
    saveWithWarning(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onClearAllLayered: () => {
    appState.layered = normalizeLayeredMap(null);
    sound.playEquip();
    rebuildPlayerSprite();
    saveWithWarning(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onClaimAchievement: (achId) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || !isAchievementUnlocked(ach, appState)) return;
    if (appState.claimedAchievements.includes(achId)) return;
    appState.claimedAchievements.push(achId);
    appState.gold += ach.reward;
    if (ach.threadReward) {
      appState.mirageThreads = (appState.mirageThreads || 0) + ach.threadReward;
    }
    sound.playChest();
    persist();
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onToggleAchievementPassive: (achId) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || !isAchievementUnlocked(ach, appState)) return;
    if (!Array.isArray(appState.disabledAchievementPassives)) {
      appState.disabledAchievementPassives = [];
    }
    const idx = appState.disabledAchievementPassives.indexOf(achId);
    if (idx >= 0) {
      appState.disabledAchievementPassives.splice(idx, 1);
    } else {
      appState.disabledAchievementPassives.push(achId);
    }
    sound.playEquip();
    saveWithWarning(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onSetAllAchievementPassives: (enabled) => {
    if (enabled) {
      appState.disabledAchievementPassives = [];
    } else {
      appState.disabledAchievementPassives = ACHIEVEMENTS
        .filter((a) => isAchievementUnlocked(a, appState))
        .map((a) => a.id);
    }
    sound.playEquip();
    saveWithWarning(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onToggleBgm: () => {
    sound.init();
    const enabled = sound.toggleBgm();
    appState.bgmEnabled = enabled;
    ui.setBgmUI(enabled);
    if (enabled) {
      const tr = getCurrentBgmTrack();
      if (tr) sound.playBgm(tr);
    }
    saveWithWarning(appState);
  },
  onToggleReachCircle: () => {
    appState.showReachCircle = !(appState.showReachCircle ?? true);
    ui.setReachCircleUI(appState.showReachCircle);
    sound.playEquip();
    saveWithWarning(appState);
  },
  onChangeBgmVolume: (volume) => {
    sound.init();
    sound.setBgmVolume(volume);
    appState.bgmVolume = sound.bgmVolume;
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    saveWithWarning(appState);
  },
  onChangeSeVolume: (volume, preview = false) => {
    sound.init();
    sound.setSeVolume(volume);
    appState.seVolume = sound.seVolume;
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    saveWithWarning(appState);
    if (preview) sound.playEquip();
  },
  onOpenSettings: () => {
    ui.setMuteUI(appState.muted);
    ui.setBgmUI(appState.bgmEnabled);
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    ui.setReachCircleUI(appState.showReachCircle ?? true);
    ui.openSettingsModal(exportSaveDataJson(appState));
  },
  onBackToTitle: () => {
    showTitleScreen();
  },
  onOpenShop: () => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    ui.renderShopModal(appState, { lastResult: null });
  },
  onBuyShopBox: (boxId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const box = SHOP_BOXES.find((b) => b.id === boxId);
    if (!box || appState.gold < box.price) return;
    const maxStage = STAGES[Math.min(STAGES.length - 1, appState.unlockedStageIndex || 0)] || STAGES[0];
    const discoveredSet = getDiscoveredItemKeySet(appState);
    const item = rollShopBoxItem(boxId, maxStage.stagePower, discoveredSet);
    const isNew = !discoveredSet.has(getItemCodexKey(item));
    appState.gold -= box.price;
    item.isNew = true;
    appState.inventory.push(item);
    appState.career.shopBuys = (appState.career.shopBuys || 0) + 1;
    registerDiscoveredItems(appState, [item]);
    const newlyEligible = registerEpicDiscoveredFromItems(appState, [item]);
    persist();
    renderActiveCamp();
    if (newlyEligible.length > 0) {
      ui.showGlobalToast(`🧵 重ね着作成可能: ${newlyEligible.join(" / ")}（幻影の糸で作成できます）`);
    }
    const result = { item, isNew };
    ui.renderShopModal(appState, { lastResult: result });
    sound.init();
    sound.playGachaCharge();
    ui.playShopGachaReveal(appState, box, result, (rarity) => {
      sound.playGachaReveal(rarity);
    });
  },
  onShopEquipItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    appState.equipped[item.slot] = item.id;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
    ui.renderShopModal(appState);
    ui.refreshShopGachaResult(appState);
  },
  onShopToggleLockItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    item.locked = !item.locked;
    sound.playEquip();
    persist();
    renderActiveCamp();
    ui.renderShopModal(appState);
    ui.refreshShopGachaResult(appState);
  },
  onShopSellItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item || appState.equipped[item.slot] === item.id || item.locked) return;
    appState.gold += getSellPrice(item);
    appState.inventory = appState.inventory.filter((i) => i.id !== itemId);
    appState.career.totalSells = (appState.career.totalSells || 0) + 1;
    sound.playGem();
    persist();
    renderActiveCamp();
    ui.renderShopModal(appState);
    ui.refreshShopGachaResult(appState);
  },
  onResultEquipItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    appState.equipped[item.slot] = item.id;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    ui.refreshResultLootList(appState);
  },
  onResultToggleLockItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    item.locked = !item.locked;
    sound.playEquip();
    persist();
    ui.refreshResultLootList(appState);
  },
  onResultSellItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item || appState.equipped[item.slot] === item.id || item.locked) return;
    appState.gold += getSellPrice(item);
    appState.inventory = appState.inventory.filter((i) => i.id !== itemId);
    appState.career.totalSells = (appState.career.totalSells || 0) + 1;
    sound.playGem();
    persist();
    ui.refreshResultLootList(appState);
  },
  onExportSaveJson: () => exportSaveDataJson(appState),
  onValidateSaveJson: (rawText) => parseAndValidateSaveData(rawText),
  onImportSaveJson: (rawText) => {
    const parsed = parseAndValidateSaveData(rawText);
    if (!parsed.ok) return parsed;
    debugActive = false;
    debugState = null;
    saveGameData(parsed.data);
    initAppState();
    ui.selectedItemId = null;
    ui.setMuteUI(appState.muted);
    ui.setBgmUI(appState.bgmEnabled);
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    ui.setReachCircleUI(appState.showReachCircle ?? true);
    if (appState.bgmEnabled && !appState.muted) {
      const tr = getCurrentBgmTrack();
      if (tr) sound.playBgm(tr);
    } else {
      sound.stopBgmTimer();
    }
    sound.playUpgrade();
    renderActiveCamp();
    return { ok: true, exportJson: exportSaveDataJson(appState) };
  },
  onTogglePause: () => {
    if (mode === "BATTLE") {
      mode = "PAUSED";
      joystick.active = false;
      ui.showPauseModal(player, elementSys);
    } else if (mode === "PAUSED") {
      mode = "BATTLE";
      ui.showScreen("BATTLE");
    }
  },
  onSellItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    if (appState.equipped[item.slot] === item.id || item.locked) return;
    const price = getSellPrice(item);
    appState.gold += price;
    appState.inventory = appState.inventory.filter((i) => i.id !== itemId);
    appState.career.totalSells = (appState.career.totalSells || 0) + 1;
    sound.playGem();
    persist();
    renderActiveCamp();
  },
  onToggleLockItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    item.locked = !item.locked;
    sound.playEquip();
    persist();
    renderActiveCamp();
  },
  onBulkSell: (maxRarity = "uncommon") => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const allowedMap = {
      common: new Set(["common"]),
      uncommon: new Set(["common", "uncommon"]),
      rare: new Set(["common", "uncommon", "rare"]),
    };
    const labelMap = {
      common: "Common",
      uncommon: "Common / Uncommon",
      rare: "Common / Uncommon / Rare",
    };
    const allowed = allowedMap[maxRarity] || allowedMap.uncommon;
    const label = labelMap[maxRarity] || labelMap.uncommon;
    const eqIds = new Set(Object.values(appState.equipped));
    const targets = appState.inventory.filter(
      (it) => !eqIds.has(it.id) && !it.locked && allowed.has(it.rarity)
    );
    if (targets.length === 0) {
      ui.showGlobalToast(`売却対象（未装備・未ロックの ${label}）がありません。`, "info");
      return;
    }
    const totalGold = targets.reduce((sum, it) => sum + getSellPrice(it), 0);
    ui.openConfirmModal({
      title: "🧹 一括売却の確認",
      message: `未装備・未ロックの ${label} 装備 ${targets.length} 個を一括売却しますか？`,
      note: `獲得ゴールド: +${totalGold} G（ロック中・装備中のアイテムは保護されます）`,
      confirmLabel: `🪙 ${targets.length}個を売却 (+${totalGold} G)`,
      danger: true,
      onConfirm: () => {
        const targetIds = new Set(targets.map((t) => t.id));
        appState.inventory = appState.inventory.filter((it) => !targetIds.has(it.id));
        appState.gold += totalGold;
        appState.career.totalSells = (appState.career.totalSells || 0) + targets.length;
        sound.playChest();
        persist();
        renderActiveCamp();
        ui.showGlobalToast(`🪙 ${targets.length} 個を売却して +${totalGold} G を獲得しました！`);
      },
    });
  },
  onStartBattle: (stageIndex) => {
    startBattle(stageIndex);
  },
  onToggleMute: () => {
    const muted = sound.toggleMute();
    appState.muted = muted;
    ui.setMuteUI(muted);
    saveWithWarning(appState);
  },
  onResetSave: () => {
    debugActive = false;
    debugState = null;
    clearSaveData();
    initAppState();
    ui.selectedItemId = null;
    ui.setMuteUI(appState.muted);
    ui.setBgmUI(appState.bgmEnabled);
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    ui.setReachCircleUI(appState.showReachCircle ?? true);
    renderActiveCamp();
    if (ui.isSettingsModalOpen()) {
      ui.openSettingsModal(exportSaveDataJson(appState));
      ui.setSettingsStatus("セーブデータを初期化しました。", "info");
    }
  },
  onRequestRetreat: () => {
    if (mode !== "BATTLE" && mode !== "PAUSED") return;
    retreatReturnMode = mode;
    if (mode === "BATTLE") {
      mode = "PAUSED";
      joystick.active = false;
    }
    ui.openRetreatModal();
  },
  onCancelRetreat: () => {
    ui.closeRetreatModal();
    if (retreatReturnMode === "BATTLE" && mode === "PAUSED") {
      mode = "BATTLE";
    }
    retreatReturnMode = null;
  },
  onRetreatBattle: () => {
    retreatReturnMode = null;
    ui.closeRetreatModal();
    finishBattle(false);
  },
  onReturnCamp: () => {
    enterCamp();
  },
  onRetryBattle: () => {
    startBattle(currentStageIndex);
  },
  onNextStage: (nextIndex) => {
    startBattle(nextIndex);
  },
  onTriggerDash: () => {
    if (mode === "BATTLE" && player) {
      player.triggerDash(getMoveVector());
    }
  },
});

// ==================== 状態遷移 ====================
function getCurrentBgmTrack() {
  if (mode === "CAMP") return "camp";
  if (mode === "TITLE" || mode === "RESULT") return null;
  if (enemyMgr?.bossRef && !enemyMgr.bossRef.dead) return "boss";
  return getBattleBgmTrack(STAGES[currentStageIndex]);
}

function enterCamp() {
  mode = "CAMP";
  joystick.active = false;
  rebuildPlayerSprite();
  sound.playBgm("camp");
  ui.showScreen("CAMP");
  renderActiveCamp();
}

function startBattle(stageIndex) {
  sound.init();
  const requested = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
  if (!(DEBUG_MODE_ENABLED && debugActive) && !isStageUnlocked(requested, appState)) {
    ui.showGlobalToast("🔒 解放条件（前ステージクリア＆実績数）を満たしていません", "info");
    return;
  }
  currentStageIndex = requested;
  const stNow = getActiveState();
  const difficulty = resolveStageDifficulty(currentStageIndex, stNow, DEBUG_MODE_ENABLED && debugActive);
  const stage = buildEffectiveStage(STAGES[currentStageIndex], difficulty);
  currentBattleStage = stage;
  sound.playBgm(getBattleBgmTrack(stage));
  if (!(DEBUG_MODE_ENABLED && debugActive)) {
    appState.lastStageIndex = currentStageIndex;
    persist();
  }

  rebuildPlayerSprite();
  elementSys = new ElementSystem();
  const activePassives = getActiveAchievementPassives(appState);
  const equippedNow = getEquippedItemsMap();
  if (!(DEBUG_MODE_ENABLED && debugActive)) {
    const wt = equippedNow.weapon?.weaponType;
    if (wt) {
      if (!Array.isArray(appState.career.weaponTypesUsed)) appState.career.weaponTypesUsed = [];
      if (!appState.career.weaponTypesUsed.includes(wt)) {
        appState.career.weaponTypesUsed.push(wt);
        persist();
      }
    }
  }
  player = new Player(equippedNow, spriteCache, elementSys, activePassives);
  player.visualWeapon = getVisualItemsMap().weapon || equippedNow.weapon || null;
  enemyMgr = new EnemyManager(stage, { goldBonus: player.stats.goldBonus || 0 });
  pendingLevelUps = 0;
  pendingElementUps = 0;
  levelUpRerolls = 3;
  elementRerolls = 2;
  battleElapsed = 0;
  victoryDelayTimer = -1;
  screenShake = 0;
  hitStopTimer = 0;
  slowMoTimer = 0;
  bossFlashAlpha = 0;
  lastSeenBossKills = 0;
  joystick.active = false;

  // 初期スポーン（開始直後から少し敵がいると楽しい）
  for (let i = 0; i < 4; i++) {
    const firstEnemy = stage.enemies[0];
    enemyMgr.spawnEnemy(firstEnemy.kind, firstEnemy.variant, player, { timeFactor: 1 });
  }

  mode = "BATTLE";
  ui.showScreen("BATTLE");
  ui.setBattleDebugMode(DEBUG_MODE_ENABLED && debugActive);
  ui.updateBattleHud(player, enemyMgr, stage, 0, elementSys);
  ui.showToast(
    DEBUG_MODE_ENABLED && debugActive
      ? `🧪 試着バトル: ${stage.name}（セーブ非保存）`
      : `⚔️ ${stage.name} スタート！`
  );
}

function processPendingModals() {
  if (mode !== "BATTLE") return;
  if (pendingElementUps > 0) {
    pendingElementUps -= 1;
    triggerElementUp();
  } else if (pendingLevelUps > 0) {
    pendingLevelUps -= 1;
    triggerLevelUp();
  }
}

function rollLevelUpChoices(excludeIds = new Set()) {
  const fresh = LEVELUP_UPGRADES.filter((u) => !excludeIds.has(u.id));
  const poolSource = fresh.length >= 3 ? fresh : LEVELUP_UPGRADES;
  return [...poolSource].sort(() => Math.random() - 0.5).slice(0, 3);
}

function triggerLevelUp(excludeIds = new Set()) {
  mode = "LEVELUP";
  joystick.active = false;
  sound.playLevelUp();

  const pool = rollLevelUpChoices(excludeIds);
  ui.showLevelUpModal(
    pool,
    (choice) => {
      choice.apply(player.buffs, player);
      player.upgradeCounts[choice.id] = (player.upgradeCounts[choice.id] || 0) + 1;
      player.recalcStats();
      sound.playEquip();
      mode = "BATTLE";
      ui.showScreen("BATTLE");
      processPendingModals();
    },
    {
      rerollsLeft: levelUpRerolls,
      onReroll: () => {
        if (levelUpRerolls <= 0) return;
        levelUpRerolls -= 1;
        sound.playEquip();
        const nextExclude = new Set(pool.map((p) => p.id));
        triggerLevelUp(nextExclude);
      },
    }
  );
}

function triggerElementUp(prevIds = null) {
  mode = "ELEMENT_UP";
  joystick.active = false;
  sound.playChest();

  let choices = elementSys.rollChoices();
  if (prevIds) {
    const prevKey = prevIds.join(",");
    for (let attempt = 0; attempt < 4; attempt++) {
      if (choices.map((c) => c.id).join(",") !== prevKey) break;
      choices = elementSys.rollChoices();
    }
  }
  ui.showElementModal(
    choices,
    (choice) => {
      elementSys.applyChoice(choice.id);
      if (!appState.discoveredElements.includes(choice.id)) {
        appState.discoveredElements.push(choice.id);
        persist();
      }
      player.recalcStats();
      ui.showToast(
        choice.isUltimate
          ? `👑 全属性統合【${choice.def.icon}${choice.def.name} Lv.${choice.nextLv}】降臨！`
          : choice.isFusion
            ? `✨ 合成属性【${choice.def.icon}${choice.def.name} Lv.${choice.nextLv}】覚醒！`
            : `🔮 ${choice.def.icon}${choice.def.name}属性 Lv.${choice.nextLv} 付与！`
      );
      mode = "BATTLE";
      ui.showScreen("BATTLE");
      processPendingModals();
    },
    {
      rerollsLeft: elementRerolls,
      elementSys,
      stage: currentBattleStage,
      onReroll: () => {
        if (elementRerolls <= 0) return;
        elementRerolls -= 1;
        sound.playEquip();
        triggerElementUp(choices.map((c) => c.id));
      },
    }
  );
}

function finishBattle(cleared) {
  mode = "RESULT";
  joystick.active = false;
  const stage = currentBattleStage || STAGES[currentStageIndex];

  // クリア時、残っている宝箱を自動回収
  if (cleared && enemyMgr.chests.length > 0) {
    for (const c of enemyMgr.chests) {
      const weights = { ...stage.rarityWeights };
      if (c.guaranteedRare) {
        weights.common = 0;
        weights.rare *= 2;
        weights.epic *= 2;
      }
      enemyMgr.lootEarned.push(rollLootItem(weights, stage.stagePower, stage));
    }
    enemyMgr.chests = [];
  }

  // 戦利品を反映＆セーブ（デバッグ試着中は通常セーブデータを変更しない）
  let newlyUnlockedStage = null;
  let difficultyUnlockHint = null;
  let endlessNewRecordHint = null;
  let newlyUnlockedLayered = [];
  if (!(DEBUG_MODE_ENABLED && debugActive)) {
    const prevHighestUnlocked = getHighestUnlockedStageIndex(appState);
    const wasNormalCleared = appState.clearedStages.includes(stage.id);
    const wasHardCleared = (appState.clearedHardStages || []).includes(stage.id);
    for (const it of enemyMgr.lootEarned) {
      if (it) it.isNew = true;
    }
    appState.gold += enemyMgr.goldEarned;
    appState.mirageThreads = (appState.mirageThreads || 0) + (enemyMgr.threadsEarned || 0);
    appState.inventory.push(...enemyMgr.lootEarned);
    registerDiscoveredItems(appState, enemyMgr.lootEarned);
    newlyUnlockedLayered = registerEpicDiscoveredFromItems(appState, enemyMgr.lootEarned);
    appState.career.totalKills = (appState.career.totalKills || 0) + enemyMgr.kills;
    appState.career.bossKills = (appState.career.bossKills || 0) + (enemyMgr.bossKills || 0);
    appState.career.justDodgeCount = (appState.career.justDodgeCount || 0) + (player?.justDodgeCount || 0);
    appState.career.enragedBossKills = (appState.career.enragedBossKills || 0) + (enemyMgr?.enragedBossKills || 0);
    appState.career.battlesPlayed = (appState.career.battlesPlayed || 0) + 1;
    appState.career.maxBattleLevel = Math.max(appState.career.maxBattleLevel || 0, player?.level || 1);
    if (stage.isEndless) {
      const sec = Math.floor(battleElapsed);
      appState.career.endlessBestSec = Math.max(appState.career.endlessBestSec || 0, sec);
      if (!appState.career.endlessBestByStage || typeof appState.career.endlessBestByStage !== "object") {
        appState.career.endlessBestByStage = {};
      }
      const prevBest = Math.floor(appState.career.endlessBestByStage[stage.id] || 0);
      if (sec > prevBest) {
        appState.career.endlessBestByStage[stage.id] = sec;
        const mm = String(Math.floor(sec / 60)).padStart(2, "0");
        const ss = String(sec % 60).padStart(2, "0");
        endlessNewRecordHint = `🎉 NEW RECORD! ${stage.shortName} エンドレス自己ベスト更新（${mm}:${ss}）`;
      }
    }
    if (cleared) {
      if (!wasNormalCleared) {
        appState.clearedStages.push(stage.id);
        difficultyUnlockHint = `🔥 ${stage.shortName} の「ハード」難易度が解放されました！`;
      }
      if (stage.isHard) {
        if (!Array.isArray(appState.clearedHardStages)) appState.clearedHardStages = [];
        if (!wasHardCleared) {
          appState.clearedHardStages.push(stage.id);
          difficultyUnlockHint = `∞ ${stage.shortName} の「エンドレス」難易度が解放されました！`;
        }
      }
    }
    const nextHighestUnlocked = getHighestUnlockedStageIndex(appState);
    appState.unlockedStageIndex = nextHighestUnlocked;
    if (nextHighestUnlocked > prevHighestUnlocked) {
      appState.lastStageIndex = nextHighestUnlocked;
      newlyUnlockedStage = STAGES[nextHighestUnlocked];
    }
    persist();
  }
  sound.stopBgmTimer();

  if (cleared) {
    sound.playVictory();
  } else {
    sound.playDefeat();
  }

  const nextStageIdx = cleared && currentStageIndex + 1 < STAGES.length ? currentStageIndex + 1 : null;
  const canGoNext = nextStageIdx !== null && isStageUnlocked(nextStageIdx, appState, DEBUG_MODE_ENABLED && debugActive);
  const nextStageIndex = canGoNext ? nextStageIdx : null;
  let nextStageLockHint = null;
  if (cleared && nextStageIdx !== null && !canGoNext) {
    const reqAch = STAGES[nextStageIdx].requiredAchievements || 0;
    const curAch = getUnlockedAchievementCount(appState);
    if (curAch < reqAch) {
      nextStageLockHint = `🔒 ${STAGES[nextStageIdx].shortName}は実績あと${Math.max(0, reqAch - curAch)}個で解放（${curAch}/${reqAch}）`;
    }
  }

  const battleReport = enemyMgr.getBattleReport(
    battleElapsed,
    player?.equippedItems?.weapon?.name || null
  );

  ui.showResultModal({
    cleared,
    elapsedTime: battleElapsed,
    kills: enemyMgr.kills,
    gold: enemyMgr.goldEarned,
    threads: enemyMgr.threadsEarned || 0,
    newlyUnlockedLayered,
    loot: enemyMgr.lootEarned,
    state: appState,
    canManageLoot: !(DEBUG_MODE_ENABLED && debugActive),
    nextStageIndex,
    nextStageLockHint,
    difficultyUnlockHint,
    endlessNewRecordHint,
    newlyUnlockedStage,
    battleReport,
    isHard: Boolean(stage.isHard),
    isEndless: Boolean(stage.isEndless),
  });
}

// ==================== 入力ハンドリング ====================
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && ui.isConfirmModalOpen()) {
    e.preventDefault();
    ui.closeConfirmModal();
    return;
  }
  if (e.code === "Escape" && ui.isPresetRenameModalOpen()) {
    e.preventDefault();
    ui.closePresetRenameModal();
    return;
  }
  if (mode === "LEVELUP" || mode === "ELEMENT_UP") {
    if (e.code === "KeyR") {
      e.preventDefault();
      ui.triggerChoiceReroll?.();
      return;
    }
    const numMap = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2 };
    if (e.code in numMap) {
      e.preventDefault();
      ui.triggerChoiceByIndex(numMap[e.code]);
      return;
    }
  }
  if (mode === "CAMP" && ui.isShopGachaOpen()) {
    if (ui.isShopGachaPlaying()) {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        ui.skipShopGacha();
      }
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      ui.closeShopGacha();
      return;
    }
  }
  if (e.code === "Escape" && mode === "CAMP") {
    if (ui.isSettingsModalOpen()) {
      e.preventDefault();
      ui.closeSettingsModal();
      return;
    }
    if (ui.isShopModalOpen()) {
      e.preventDefault();
      ui.closeShopModal();
      return;
    }
    if (ui.isPhotoModalOpen()) {
      e.preventDefault();
      ui.closePhotoModal();
      return;
    }
    if (ui.isCodexModalOpen()) {
      e.preventDefault();
      ui.closeCodexModal();
      return;
    }
  }
  keys.add(e.code);
  if (e.code === "Escape" && ui.isRetreatModalOpen()) {
    e.preventDefault();
    ui.closeRetreatModal();
    if (retreatReturnMode === "BATTLE" && mode === "PAUSED") {
      mode = "BATTLE";
    }
    retreatReturnMode = null;
    return;
  }
  if ((e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") && mode === "BATTLE" && player) {
    e.preventDefault();
    player.triggerDash(getMoveVector());
    return;
  }
  if ((e.code === "Escape" || e.code === "KeyP") && (mode === "BATTLE" || mode === "PAUSED")) {
    e.preventDefault();
    if (mode === "BATTLE") {
      mode = "PAUSED";
      joystick.active = false;
      ui.showPauseModal(player, elementSys);
    } else {
      mode = "BATTLE";
      ui.showScreen("BATTLE");
    }
  }
});

// 初回ユーザー操作でBGM用のAudioContextを解禁
window.addEventListener(
  "pointerdown",
  () => {
    sound.init();
    if (mode === "CAMP") sound.playBgm("camp");
  },
  { once: true }
);

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

function autoPauseOnBackground() {
  keys.clear();
  joystick.active = false;
  if (mode === "BATTLE" && player && elementSys) {
    mode = "PAUSED";
    ui.showPauseModal(player, elementSys);
  }
}

window.addEventListener("blur", autoPauseOnBackground);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) autoPauseOnBackground();
});

// タッチ／マウスドラッグによるバーチャルジョイスティック
canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "BATTLE") return;
  sound.init();
  canvas.setPointerCapture(e.pointerId);
  joystick.active = true;
  joystick.pointerId = e.pointerId;
  joystick.originX = e.clientX;
  joystick.originY = e.clientY;
  joystick.curX = e.clientX;
  joystick.curY = e.clientY;
  joystick.dx = 0;
  joystick.dy = 0;
});

canvas.addEventListener("pointermove", (e) => {
  if (!joystick.active || e.pointerId !== joystick.pointerId) return;
  const rx = e.clientX - joystick.originX;
  const ry = e.clientY - joystick.originY;
  const dist = Math.hypot(rx, ry);
  const clamped = Math.min(dist, joystick.maxRadius);
  const ang = Math.atan2(ry, rx);
  joystick.curX = joystick.originX + Math.cos(ang) * clamped;
  joystick.curY = joystick.originY + Math.sin(ang) * clamped;
  joystick.dx = dist > 6 ? (Math.cos(ang) * clamped) / joystick.maxRadius : 0;
  joystick.dy = dist > 6 ? (Math.sin(ang) * clamped) / joystick.maxRadius : 0;
});

function releaseJoystick(e) {
  if (joystick.active && e.pointerId === joystick.pointerId) {
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
  }
}
canvas.addEventListener("pointerup", releaseJoystick);
canvas.addEventListener("pointercancel", releaseJoystick);

function getMoveVector() {
  let x = 0;
  let y = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) y -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) y += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;

  if (x === 0 && y === 0 && joystick.active) {
    x = joystick.dx;
    y = joystick.dy;
  }
  return { x, y };
}

// ==================== キャンバスリサイズ＆背景タイル描画 ====================
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function hashTile(tx, ty) {
  let n = Math.imul(tx, 374761393) + Math.imul(ty, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) % 100;
}

function drawBackgroundTiles(camX, camY, stage) {
  const tileSize = 48;
  const tc = stage.tileColors;
  const startCol = Math.floor((camX - canvas.width / 2) / tileSize) - 1;
  const endCol = Math.ceil((camX + canvas.width / 2) / tileSize) + 1;
  const startRow = Math.floor((camY - canvas.height / 2) / tileSize) - 1;
  const endRow = Math.ceil((camY + canvas.height / 2) / tileSize) + 1;

  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      const wx = col * tileSize;
      const wy = row * tileSize;
      const isAlt = (col + row) & 1;
      ctx.fillStyle = isAlt ? tc.alt : tc.base;
      ctx.fillRect(wx, wy, tileSize, tileSize);

      // ステージ別の背景ドット装飾
      const h = hashTile(col, row);
      if (stage.theme === "forest") {
        if (h < 14) {
          // 落ち葉ドット
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : tc.detail2;
          ctx.fillRect(wx + 12, wy + 18, 6, 4);
          ctx.fillRect(wx + 16, wy + 20, 4, 3);
        } else if (h < 19) {
          // 小さな切り株
          ctx.fillStyle = "#5c3720";
          ctx.fillRect(wx + 20, wy + 22, 10, 8);
          ctx.fillStyle = "#a36c45";
          ctx.fillRect(wx + 22, wy + 22, 6, 4);
        }
      } else if (stage.theme === "cave") {
        if (h < 16) {
          // 岩盤のひび・小石
          ctx.fillStyle = tc.accent1;
          ctx.fillRect(wx + 10, wy + 16, 10, 3);
          ctx.fillRect(wx + 18, wy + 19, 4, 4);
        } else if (h < 22) {
          // 光るクリスタル鉱石ドット
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : tc.detail2;
          ctx.fillRect(wx + 22, wy + 18, 6, 10);
          ctx.fillRect(wx + 28, wy + 22, 4, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx + 24, wy + 20, 2, 3);
        }
      } else if (stage.theme === "astral") {
        // 星屑の聖域（宇宙タイル＋瞬く星ドット）
        if (h < 14) {
          ctx.fillStyle = tc.accent1;
          ctx.fillRect(wx + 12, wy + 12, 24, 24);
        } else if (h < 26) {
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : tc.detail2;
          ctx.fillRect(wx + 20, wy + 18, 4, 4);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx + 21, wy + 19, 2, 2);
        }
      } else if (stage.theme === "beach") {
        // 常夏のサンゴビーチ（砂浜＋浅瀬の波ライン・サンゴ・貝殻）
        if (Math.abs((col + row) % 7) === 0 && h < 42) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.36)";
          ctx.fillRect(wx, wy + 18, tileSize, 12);
          ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
          ctx.fillRect(wx + 6, wy + 16, 18, 3);
        } else if (h < 12) {
          // サンゴ・貝殻ドット
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : "#fff7ed";
          ctx.fillRect(wx + 16, wy + 20, 6, 5);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx + 18, wy + 21, 2, 2);
        } else if (h < 20) {
          // 砂のきらめき・ヒトデ小ドット
          ctx.fillStyle = tc.detail2;
          ctx.fillRect(wx + 28, wy + 14, 4, 4);
        }
      } else if (stage.theme === "volcano") {
        // 紅蓮の溶岩神殿（黒曜石タイル＋脈打つ溶岩亀裂・火の粉）
        if (h < 14) {
          ctx.fillStyle = tc.accent1;
          ctx.fillRect(wx + 6, wy + 6, 36, 36);
          ctx.fillStyle = tc.detail1;
          ctx.fillRect(wx + 10, wy + 22, 16, 3);
          ctx.fillRect(wx + 22, wy + 22, 3, 12);
          ctx.fillStyle = tc.detail2;
          ctx.fillRect(wx + 14, wy + 23, 6, 1);
        } else if (h < 24) {
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : tc.detail2;
          ctx.fillRect(wx + 22, wy + 16, 4, 4);
        }
      } else if (stage.theme === "closet") {
        // 夢幻のクロゼット回廊（チェック床＋金飾り・薔薇・光粒）
        if (h < 15) {
          ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
          ctx.lineWidth = 2;
          ctx.strokeRect(wx + 6, wy + 6, tileSize - 12, tileSize - 12);
        } else if (h < 24) {
          ctx.fillStyle = h % 2 === 0 ? tc.detail2 : tc.detail1;
          ctx.fillRect(wx + 20, wy + 18, 6, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx + 22, wy + 20, 2, 2);
        }
      } else {
        // はじまりの草原
        if (h < 18) {
          ctx.fillStyle = tc.accent1;
          ctx.fillRect(wx + 12, wy + 18, 6, 3);
          ctx.fillRect(wx + 15, wy + 15, 3, 3);
        } else if (h < 25) {
          ctx.fillStyle = h % 2 === 0 ? tc.detail1 : tc.detail2;
          ctx.fillRect(wx + 24, wy + 22, 6, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx + 26, wy + 24, 2, 2);
        }
      }
    }
  }
}

function drawVirtualJoystick() {
  if (!joystick.active) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(joystick.originX, joystick.originY, joystick.maxRadius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 196, 224, 0.65)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(joystick.curX, joystick.curY, 20, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 111, 165, 0.72)";
  ctx.fill();
  ctx.restore();
}

// ==================== メインループ ====================
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  animClock += dt;

  if (mode === "CAMP") {
    const visualWeapon = getVisualItemsMap().weapon;
    const wArg = visualWeapon || "sword";
    ui.renderPreview(spriteCache, animClock, wArg);
    if (ui.isPhotoModalOpen()) {
      ui.renderPhotoPreview(spriteCache, animClock, wArg);
    }
  } else if (mode === "BATTLE" && player && enemyMgr) {
    const stage = currentBattleStage || STAGES[currentStageIndex];
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 16);
    if (bossFlashAlpha > 0) bossFlashAlpha = Math.max(0, bossFlashAlpha - dt * 1.9);

    let simDt = dt;
    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - dt);
      simDt = 0;
    } else if (slowMoTimer > 0) {
      slowMoTimer = Math.max(0, slowMoTimer - dt);
      simDt = dt * 0.25;
    }

    if (simDt > 0) {
      battleElapsed += simDt;

      const moveVec = getMoveVector();
      player.update(
        simDt,
        moveVec,
        enemyMgr.enemies,
        (enemy, dmg, isCrit, kbX, kbY) => {
          enemyMgr.damageEnemy(enemy, dmg, isCrit, kbX, kbY);
          if (elementSys) {
            elementSys.onWeaponHitEnemy(enemy, player, enemyMgr.enemies, enemyMgr);
          }
        },
        (amt) => {
          screenShake = Math.max(screenShake, amt);
        },
        enemyMgr
      );

      if (elementSys) {
        elementSys.update(simDt, enemyMgr.enemies, enemyMgr, player);
      }

      enemyMgr.update(simDt, battleElapsed, player, {
        onToast: (msg) => ui.showToast(msg),
        onLevelUp: () => {
          pendingLevelUps += 1;
        },
        onElementOrb: (pts) => {
          const mult = player?.stats?.elemOrbMult || 1;
          const gained = Math.round(pts * mult * 10) / 10;
          if (elementSys && elementSys.addPoints(gained)) {
            pendingElementUps += 1;
          }
        },
        onChestOpened: (item, opts = {}) => {
          const rar = RARITIES[item.rarity];
          if (opts.isBossReward) {
            ui.showToast(`👑 ボス報酬！ [${rar.label}] ${item.name} を獲得！`);
          } else {
            ui.showToast(`🎁 宝箱！ [${rar.label}] ${item.name} を獲得！`);
          }
        },
      });

      if (enemyMgr.bossKills > lastSeenBossKills) {
        lastSeenBossKills = enemyMgr.bossKills;
        hitStopTimer = 0.12;
        slowMoTimer = 0.75;
        bossFlashAlpha = 0.75;
        screenShake = Math.max(screenShake, 10);
      }
    }

    processPendingModals();

    // 勝敗チェック
    if (player.hp <= 0) {
      finishBattle(false);
    } else if (enemyMgr.bossDefeated) {
      if (victoryDelayTimer < 0) {
        victoryDelayTimer = 1.3;
        ui.showToast("✨ BOSS撃破！！");
      } else {
        victoryDelayTimer -= dt;
        if (victoryDelayTimer <= 0) {
          finishBattle(true);
        }
      }
    }

    // 描画
    renderBattleFrame(stage);
    ui.updateBattleHud(player, enemyMgr, stage, battleElapsed, elementSys);
  } else if ((mode === "LEVELUP" || mode === "ELEMENT_UP" || mode === "PAUSED" || mode === "RESULT") && player && enemyMgr) {
    // モーダル背面も静止フレームを維持
    renderBattleFrame(currentBattleStage || STAGES[currentStageIndex]);
  }

  requestAnimationFrame(loop);
}

function renderBattleFrame(stage) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 2 : 0;
  const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 2 : 0;

  ctx.save();
  ctx.translate(
    Math.round(canvas.width / 2 - player.x + shakeX),
    Math.round(canvas.height / 2 - player.y + shakeY)
  );

  drawBackgroundTiles(player.x, player.y, stage);
  if (elementSys) elementSys.drawGroundEffects(ctx);
  enemyMgr.draw(ctx);
  player.draw(ctx, 2, { showReachCircle: appState.showReachCircle !== false }); // 32x40 を 2倍（64x80）でくっきり描画
  if (elementSys) elementSys.drawTopEffects(ctx, player);

  ctx.restore();

  enemyMgr.drawOffscreenIndicators(ctx, player, canvas.width, canvas.height, animClock);

  if (bossFlashAlpha > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 248, 220, ${(bossFlashAlpha * 0.65).toFixed(3)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  drawVirtualJoystick();
}

// ==================== 起動時スプラッシュ演出 ====================
// Created by Uruu → Gemini → タイトル画面
function runSplashSequence(onComplete) {
  const splashOverlay = document.getElementById("splashOverlay");
  const splashSceneCreator = document.getElementById("splashSceneCreator");
  const splashSceneGemini = document.getElementById("splashSceneGemini");
  if (!splashOverlay || !splashSceneCreator || !splashSceneGemini) {
    onComplete?.();
    return;
  }

  const scenes = [splashSceneCreator, splashSceneGemini];
  const timers = [];
  let finished = false;

  const schedule = (fn, delayMs) => {
    const id = setTimeout(fn, delayMs);
    timers.push(id);
    return id;
  };

  const finishSplash = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (finished) return;
    finished = true;
    for (const id of timers) clearTimeout(id);
    splashOverlay.removeEventListener("pointerdown", finishSplash);
    splashOverlay.removeEventListener("click", finishSplash);
    window.removeEventListener("keydown", onSplashKeyDown);

    splashOverlay.classList.add("is-fading-out");
    onComplete?.();
    setTimeout(() => {
      splashOverlay.classList.add("hidden");
    }, 620);
  };

  const onSplashKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    finishSplash(e);
  };

  splashOverlay.addEventListener("pointerdown", finishSplash);
  splashOverlay.addEventListener("click", finishSplash);
  window.addEventListener("keydown", onSplashKeyDown);

  const showDuration = 1650;
  const leaveDuration = 500;
  const gapDuration = 180;
  let offset = 180;

  scenes.forEach((scene, index) => {
    schedule(() => {
      scene.classList.remove("is-leaving");
      scene.classList.add("is-active");
    }, offset);

    offset += showDuration;

    schedule(() => {
      scene.classList.remove("is-active");
      scene.classList.add("is-leaving");
    }, offset);

    offset += leaveDuration;
    if (index < scenes.length - 1) {
      offset += gapDuration;
    }
  });

  schedule(() => finishSplash(), offset + 80);
}

// ==================== タイトル画面 ====================
let titleScreenCtrl = null;

function setupTitleScreen() {
  const titleScreen = document.getElementById("title-screen");
  if (!titleScreen) {
    enterCamp();
    return { arm: () => {}, show: () => {} };
  }

  let armed = false;
  let dismissed = false;

  const dismissTitle = () => {
    if (!armed || dismissed || mode !== "TITLE") return;
    dismissed = true;

    sound.init();
    sound.playEquip();
    titleScreen.classList.add("is-fading-out");
    enterCamp();
    setTimeout(() => {
      if (mode !== "TITLE") {
        titleScreen.classList.add("hidden");
      }
    }, 420);
  };

  const onTitlePointer = (e) => {
    e.preventDefault();
    dismissTitle();
  };

  const onTitleKeyDown = (e) => {
    if (mode === "TITLE" && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      dismissTitle();
    }
  };

  titleScreen.addEventListener("pointerdown", onTitlePointer);
  titleScreen.addEventListener("click", onTitlePointer);
  window.addEventListener("keydown", onTitleKeyDown);

  return {
    arm: () => {
      setTimeout(() => {
        armed = true;
      }, 180);
    },
    show: () => {
      mode = "TITLE";
      joystick.active = false;
      sound.stopBgmTimer();
      dismissed = false;
      armed = false;
      titleScreen.classList.remove("hidden", "is-fading-out");
      setTimeout(() => {
        armed = true;
      }, 180);
    },
  };
}

function showTitleScreen() {
  titleScreenCtrl?.show();
}

// ==================== 起動 ====================
initAppState();
ui.setAppVersion(APP_VERSION);
ui.setMuteUI(appState.muted);
ui.setBgmUI(appState.bgmEnabled);
ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
ui.setReachCircleUI(appState.showReachCircle ?? true);
ui.showScreen("CAMP");
renderActiveCamp();
titleScreenCtrl = setupTitleScreen();
runSplashSequence(() => titleScreenCtrl.arm());
const initialPriorityKeys = new Set();
for (const item of Object.values(getVisualItemsMap(appState))) {
  if (item?.slot && item?.spriteId) initialPriorityKeys.add(`${item.slot}:${item.spriteId}`);
}
for (const item of appState.inventory || []) {
  if (item?.slot && item?.spriteId) initialPriorityKeys.add(`${item.slot}:${item.spriteId}`);
}

onSpritesAssetsReady(() => {
  const st = getActiveState();
  spriteCache.rebuild(getVisualItemsMap(st), st.hairTheme || "sakura", true);
  if (mode === "CAMP" || mode === "TITLE") {
    renderActiveCamp();
    if (ui.isPhotoModalOpen()) {
      e.preventDefault();
      ui.closePhotoModal();
      return;
    }
    if (ui.isCodexModalOpen()) {
      ui.renderCodex(appState, spriteCache);
    }
  }
}, initialPriorityKeys);
requestAnimationFrame(loop);
