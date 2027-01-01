// メインループ・状態管理（CAMP / BATTLE / LEVELUP / RESULT）・入力（キーボード＋バーチャルジョイスティック）

import { CharacterSpriteCache, onSpritesAssetsReady } from "./sprites.js";
import {
  SLOTS,
  createStarterInventory,
  cleanupLegacyDefaultArmor,
  getItemCodexKey,
  getItemCodexCatalog,
  getUpgradeCost,
  getSellPrice,
  getRerollCost,
  rerollRandomOps,
  rollLootItem,
  RARITIES,
  WEAPON_TYPES,
} from "./items.js";
import { Player, LEVELUP_UPGRADES } from "./player.js";
import { EnemyManager } from "./enemy.js";
import { ElementSystem } from "./elements.js";
import { STAGES } from "./stages.js";
import { sound } from "./audio.js";
import { loadSaveData, saveGameData, clearSaveData, exportSaveDataJson, parseAndValidateSaveData } from "./storage.js";
import { GameUI, ACHIEVEMENTS } from "./ui.js";

// ==================== デバッグモード設定 ====================
// false に変更するとデバッグボタンおよび全衣装試着機能を完全に無効化できる
export const DEBUG_MODE_ENABLED = true;

const DEBUG_SERIES = [
  { id: "casual", name: "普段着（カジュアル）", parts: { head: "casual_beret", body: "casual_top", arms: "casual_watch", waist: "casual_denim_skirt", feet: "casual_shoes" } },
  { id: "magical", name: "魔法少女", parts: { head: "magical_ribbon", body: "magical_top", arms: "magical_cuffs", waist: "magical_skirt", feet: "magical_boots" } },
  { id: "cafe", name: "スイーツカフェ", parts: { head: "cafe_bunny_ears", body: "cafe_blouse", arms: "cafe_wrist_frill", waist: "cafe_apron_skirt", feet: "cafe_shoes" } },
  { id: "angel", name: "エンジェル", parts: { head: "angel_halo", body: "angel_tunic", arms: "angel_bangle", waist: "angel_skirt", feet: "angel_sandals" } },
  { id: "nurse", name: "キューティーナース", parts: { head: "nurse_cap", body: "nurse_top", arms: "nurse_band", waist: "nurse_skirt", feet: "nurse_shoes" } },
  { id: "cyber", name: "サイバーパンク", parts: { head: "cyber_visor", body: "cyber_jacket", arms: "cyber_band", waist: "cyber_skirt", feet: "cyber_boots" } },
  { id: "kunoichi", name: "くノ一", parts: { head: "kunoichi_headband", body: "kunoichi_top", arms: "kunoichi_guards", waist: "kunoichi_skirt", feet: "kunoichi_boots" } },
  { id: "devil", name: "ダークデビル", parts: { head: "devil_horns", body: "devil_corset", arms: "devil_bracelets", waist: "devil_skirt", feet: "devil_boots" } },
  { id: "military", name: "ミリタリー", parts: { head: "military_cap", body: "military_jacket", arms: "military_gloves", waist: "military_skirt", feet: "military_boots" } },
  { id: "pirate", name: "パイレーツ", parts: { head: "pirate_hat", body: "pirate_top", arms: "pirate_cuffs", waist: "pirate_skirt", feet: "pirate_boots" } },
  { id: "adventurer", name: "冒険者", parts: { head: "ribbon", body: "tunic", arms: "gloves", waist: "skirt_pleated", feet: "boots" } },
  { id: "maid", name: "クラシックメイド", parts: { head: "cat_ears", body: "maid", arms: "frill_cuffs", waist: "skirt_frill", feet: "kneesocks" } },
  { id: "knight", name: "乙女の騎士", parts: { head: "knight_helm", body: "armor", arms: "gauntlets", waist: "skirt_knight", feet: "greaves" } },
  { id: "princess", name: "プリンセス", parts: { head: "tiara", body: "dress", arms: null, waist: "ribbon_sash", feet: "heels" } },
  { id: "ranger", name: "レンジャー", parts: { head: "flower_crown", body: "jacket", arms: null, waist: "belt_pouch", feet: "sneakers" } },
  { id: "sailor", name: "セーラー服", parts: { head: "sailor_hairpin", body: "sailor_top", arms: "bracelet", waist: "sailor_skirt", feet: "loose_socks" } },
  { id: "swim", name: "サマー水着", parts: { head: "swim_hairpin", body: "swim_top", arms: "wrist_misanga", waist: "swim_bottom", feet: "ankle_misanga" } },
  { id: "white_bikini", name: "白ビキニ", parts: { head: "white_bikini_hairpin", body: "white_bikini_top", arms: "white_shell_bracelet", waist: "white_bikini_bottom", feet: "white_sandals" } },
  { id: "bath", name: "風呂上り（バスタオル）", parts: { head: "bath_head_towel", body: "bath_towel_top", arms: "bath_wristband", waist: "bath_towel_bottom", feet: "bath_slippers" } },
  { id: "camisole", name: "キャミソール", parts: { head: "cami_headband", body: "camisole_top", arms: "cami_scrunchie", waist: "cami_shorts", feet: "cami_socks" } },
  { id: "goth", name: "ゴスロリ", parts: { head: "goth_headdress", body: "goth_top", arms: "goth_cuffs", waist: "goth_skirt", feet: "goth_shoes" } },
  { id: "witch", name: "魔女・星詠み", parts: { head: "witch_hat", body: "robe", arms: null, waist: null, feet: null } },
];

// ==================== アプリ状態 ====================
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

let mode = "TITLE"; // TITLE | CAMP | BATTLE | LEVELUP | ELEMENT_UP | PAUSED | RESULT
let appState = null;
let debugActive = false;
let debugState = null;
let debugSeriesColorIdx = 0;
let currentStageIndex = 0;

const spriteCache = new CharacterSpriteCache();
let player = null;
let enemyMgr = null;
let elementSys = null;
let pendingLevelUps = 0;
let pendingElementUps = 0;
let battleElapsed = 0;
let victoryDelayTimer = -1;
let screenShake = 0;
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

// ==================== セーブ・装備ヘルパー ====================
function initAppState() {
  const loaded = loadSaveData();
  if (loaded) {
    appState = {
      gold: loaded.gold ?? 50,
      unlockedStageIndex: Math.min(STAGES.length - 1, loaded.unlockedStageIndex ?? 0),
      clearedStages: Array.isArray(loaded.clearedStages) ? loaded.clearedStages : [],
      equipped: loaded.equipped || {},
      inventory: loaded.inventory || [],
      hairTheme: loaded.hairTheme || "sakura",
      presets: Array.isArray(loaded.presets) ? loaded.presets : [null, null, null],
      discoveredElements: Array.isArray(loaded.discoveredElements) ? loaded.discoveredElements : [],
      discoveredItems: Array.isArray(loaded.discoveredItems) ? loaded.discoveredItems : [],
      layered: normalizeLayeredMap(loaded.layered),
      career: {
        totalKills: loaded.career?.totalKills || 0,
        maxUpgrade: loaded.career?.maxUpgrade || 0,
        endlessBestSec: loaded.career?.endlessBestSec || 0,
      },
      claimedAchievements: Array.isArray(loaded.claimedAchievements) ? loaded.claimedAchievements : [],
      muted: Boolean(loaded.muted),
      bgmEnabled: loaded.bgmEnabled ?? true,
      bgmVolume: typeof loaded.bgmVolume === "number" && Number.isFinite(loaded.bgmVolume) ? Math.max(0, Math.min(1, loaded.bgmVolume)) : 1,
      seVolume: typeof loaded.seVolume === "number" && Number.isFinite(loaded.seVolume) ? Math.max(0, Math.min(1, loaded.seVolume)) : 1,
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
    if (cleanedLegacy || addedDiscovered || repairedEquipped) {
      persist();
    }
  } else {
    const starter = createStarterInventory();
    appState = {
      gold: 60,
      unlockedStageIndex: 0,
      clearedStages: [],
      equipped: starter.equipped,
      inventory: starter.inventory,
      hairTheme: "sakura",
      presets: [null, null, null],
      discoveredElements: [],
      discoveredItems: [],
      layered: normalizeLayeredMap(null),
      career: { totalKills: 0, maxUpgrade: 0, endlessBestSec: 0 },
      claimedAchievements: [],
      muted: false,
      bgmEnabled: true,
      bgmVolume: 1,
      seVolume: 1,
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
      out[slot] = { key: v.key, paletteIndex: Number(v.paletteIndex) || 0 };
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
  const discovered = getDiscoveredItemKeySet(state);
  const catalog = getItemCodexCatalog();
  const visual = { ...realMap };

  for (const slot of SLOTS) {
    const setting = layered[slot];
    if (!setting) continue;
    if (setting === "__hide__" && slot !== "weapon") {
      visual[slot] = null;
      continue;
    }
    if (typeof setting === "object" && setting.key && discovered.has(setting.key)) {
      const entry = (catalog[slot] || []).find((e) => e.key === setting.key);
      if (entry) {
        const pals = entry.palettes && entry.palettes.length > 0 ? entry.palettes : [entry.palette];
        const pal = pals[(setting.paletteIndex || 0) % pals.length] || entry.palette;
        visual[slot] = {
          slot,
          name: entry.name,
          spriteId: entry.spriteId,
          weaponType: entry.weaponType || null,
          palette: { ...pal },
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

function persist() {
  if (DEBUG_MODE_ENABLED && debugActive) return;
  saveGameData(appState);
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
    sound.playUpgrade();
    persist();
    renderActiveCamp();
  },
  onRerollItem: (itemId) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const item = appState.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const cost = getRerollCost(item);
    if (appState.gold < cost) return;
    if (!rerollRandomOps(item)) return;
    appState.gold -= cost;
    sound.playUpgrade();
    persist();
    renderActiveCamp();
  },
  onSelectHairTheme: (themeId) => {
    const st = getActiveState();
    st.hairTheme = themeId;
    sound.playEquip();
    rebuildPlayerSprite();
    persist();
    renderActiveCamp();
  },
  onSavePreset: (idx) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    appState.presets[idx] = {
      equipped: { ...appState.equipped },
      layered: normalizeLayeredMap(appState.layered),
      hairTheme: appState.hairTheme || "sakura",
    };
    sound.playUpgrade();
    persist();
    renderActiveCamp();
  },
  onLoadPreset: (idx) => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const preset = appState.presets?.[idx];
    if (!preset) return;
    const invIds = new Set(appState.inventory.map((i) => i.id));
    for (const [slot, id] of Object.entries(preset.equipped || {})) {
      if (id === null && slot !== "weapon") {
        appState.equipped[slot] = null;
      } else if (invIds.has(id)) {
        appState.equipped[slot] = id;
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
  },
  onOpenCodex: (initialTab = null) => {
    if (initialTab) ui.setCodexTab(initialTab);
    ui.renderCodex(appState, spriteCache);
  },
  onRenderCodex: () => {
    ui.renderCodex(appState, spriteCache);
  },
  onSetLayeredItem: (slot, entryKey, paletteIndex = 0) => {
    if (!SLOTS.includes(slot)) return;
    if (!appState.layered) appState.layered = normalizeLayeredMap(null);
    if (entryKey === null) {
      appState.layered[slot] = null;
    } else if (entryKey === "__hide__" && slot !== "weapon") {
      appState.layered[slot] = "__hide__";
    } else {
      const discovered = getDiscoveredItemKeySet(appState);
      if (!discovered.has(entryKey)) return;
      appState.layered[slot] = { key: entryKey, paletteIndex: Number(paletteIndex) || 0 };
    }
    sound.playEquip();
    rebuildPlayerSprite();
    saveGameData(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onClearAllLayered: () => {
    appState.layered = normalizeLayeredMap(null);
    sound.playEquip();
    rebuildPlayerSprite();
    saveGameData(appState);
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onClaimAchievement: (achId) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || !ach.check(appState)) return;
    if (appState.claimedAchievements.includes(achId)) return;
    appState.claimedAchievements.push(achId);
    appState.gold += ach.reward;
    sound.playChest();
    persist();
    renderActiveCamp();
    ui.renderCodex(appState, spriteCache);
  },
  onToggleBgm: () => {
    sound.init();
    const enabled = sound.toggleBgm();
    appState.bgmEnabled = enabled;
    ui.setBgmUI(enabled);
    if (enabled) sound.playBgm(mode === "CAMP" ? "camp" : "battle");
    saveGameData(appState);
  },
  onChangeBgmVolume: (volume) => {
    sound.init();
    sound.setBgmVolume(volume);
    appState.bgmVolume = sound.bgmVolume;
    saveGameData(appState);
  },
  onChangeSeVolume: (volume, preview = false) => {
    sound.init();
    sound.setSeVolume(volume);
    appState.seVolume = sound.seVolume;
    saveGameData(appState);
    if (preview) sound.playEquip();
  },
  onOpenSettings: () => {
    ui.setMuteUI(appState.muted);
    ui.setBgmUI(appState.bgmEnabled);
    ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
    ui.openSettingsModal(exportSaveDataJson(appState));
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
    if (appState.bgmEnabled && !appState.muted) {
      sound.playBgm(mode === "CAMP" ? "camp" : "battle");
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
  onBulkSell: () => {
    if (DEBUG_MODE_ENABLED && debugActive) return;
    const eqIds = new Set(Object.values(appState.equipped));
    const targets = appState.inventory.filter(
      (it) => !eqIds.has(it.id) && !it.locked && (it.rarity === "common" || it.rarity === "uncommon")
    );
    if (targets.length === 0) {
      alert("売却対象（未装備・未ロックのCommon/Uncommon）がありません。");
      return;
    }
    const totalGold = targets.reduce((sum, it) => sum + getSellPrice(it), 0);
    if (!confirm(`未装備・未ロックの Common / Uncommon 装備 ${targets.length} 個を一括売却して +${totalGold} G を獲得しますか？`)) {
      return;
    }
    const targetIds = new Set(targets.map((t) => t.id));
    appState.inventory = appState.inventory.filter((it) => !targetIds.has(it.id));
    appState.gold += totalGold;
    sound.playChest();
    persist();
    renderActiveCamp();
  },
  onStartBattle: (stageIndex) => {
    startBattle(stageIndex);
  },
  onToggleMute: () => {
    const muted = sound.toggleMute();
    appState.muted = muted;
    ui.setMuteUI(muted);
    saveGameData(appState);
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
    renderActiveCamp();
    if (ui.isSettingsModalOpen()) {
      ui.openSettingsModal(exportSaveDataJson(appState));
      ui.setSettingsStatus("セーブデータを初期化しました。", "info");
    }
  },
  onRetreatBattle: () => {
    finishBattle(false);
  },
  onReturnCamp: () => {
    enterCamp();
  },
  onRetryBattle: () => {
    startBattle(currentStageIndex);
  },
});

// ==================== 状態遷移 ====================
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
  sound.playBgm("battle");
  currentStageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
  const stage = STAGES[currentStageIndex];

  rebuildPlayerSprite();
  elementSys = new ElementSystem();
  player = new Player(getEquippedItemsMap(), spriteCache, elementSys);
  enemyMgr = new EnemyManager(stage);
  pendingLevelUps = 0;
  pendingElementUps = 0;
  battleElapsed = 0;
  victoryDelayTimer = -1;
  screenShake = 0;
  joystick.active = false;

  // 初期スポーン（開始直後から少し敵がいると楽しい）
  for (let i = 0; i < 4; i++) {
    const firstEnemy = stage.enemies[0];
    enemyMgr.spawnEnemy(firstEnemy.kind, firstEnemy.variant, player, { timeFactor: 1 });
  }

  mode = "BATTLE";
  ui.showScreen("BATTLE");
  ui.updateBattleHud(player, enemyMgr, stage, 0, elementSys);
  ui.showToast(`⚔️ ${stage.name} スタート！`);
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

function triggerLevelUp() {
  mode = "LEVELUP";
  joystick.active = false;
  sound.playLevelUp();

  // 3択をランダム選出
  const pool = [...LEVELUP_UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
  ui.showLevelUpModal(pool, (choice) => {
    choice.apply(player.buffs, player);
    player.recalcStats();
    sound.playEquip();
    mode = "BATTLE";
    ui.showScreen("BATTLE");
    processPendingModals();
  });
}

function triggerElementUp() {
  mode = "ELEMENT_UP";
  joystick.active = false;
  sound.playChest();

  const choices = elementSys.rollChoices();
  ui.showElementModal(choices, (choice) => {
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
  });
}

function finishBattle(cleared) {
  mode = "RESULT";
  joystick.active = false;
  const stage = STAGES[currentStageIndex];

  // クリア時、残っている宝箱を自動回収
  if (cleared && enemyMgr.chests.length > 0) {
    for (const c of enemyMgr.chests) {
      const weights = { ...stage.rarityWeights };
      if (c.guaranteedRare) {
        weights.common = 0;
        weights.rare *= 2;
        weights.epic *= 2;
      }
      enemyMgr.lootEarned.push(rollLootItem(weights, stage.stagePower));
    }
    enemyMgr.chests = [];
  }

  // 戦利品を反映＆セーブ（デバッグ試着中は通常セーブデータを変更しない）
  if (!(DEBUG_MODE_ENABLED && debugActive)) {
    appState.gold += enemyMgr.goldEarned;
    appState.inventory.push(...enemyMgr.lootEarned);
    registerDiscoveredItems(appState, enemyMgr.lootEarned);
    appState.career.totalKills = (appState.career.totalKills || 0) + enemyMgr.kills;
    if (stage.isEndless) {
      appState.career.endlessBestSec = Math.max(appState.career.endlessBestSec || 0, Math.floor(battleElapsed));
    }
    if (cleared) {
      if (!appState.clearedStages.includes(stage.id)) {
        appState.clearedStages.push(stage.id);
      }
      if (currentStageIndex + 1 > appState.unlockedStageIndex && currentStageIndex + 1 < STAGES.length) {
        appState.unlockedStageIndex = currentStageIndex + 1;
      }
    }
    persist();
  }
  sound.stopBgmTimer();

  if (cleared) {
    sound.playVictory();
  } else {
    sound.playDefeat();
  }

  ui.showResultModal({
    cleared,
    elapsedTime: battleElapsed,
    kills: enemyMgr.kills,
    gold: enemyMgr.goldEarned,
    loot: enemyMgr.lootEarned,
  });
}

// ==================== 入力ハンドリング ====================
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && mode === "CAMP" && ui.isSettingsModalOpen()) {
    e.preventDefault();
    ui.closeSettingsModal();
    return;
  }
  keys.add(e.code);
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

window.addEventListener("blur", () => {
  keys.clear();
  joystick.active = false;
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
    const eqWeapon = getEquippedItemsMap().weapon;
    ui.renderPreview(spriteCache, animClock, eqWeapon?.weaponType || "sword");
  } else if (mode === "BATTLE" && player && enemyMgr) {
    const stage = STAGES[currentStageIndex];
    battleElapsed += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 16);

    const moveVec = getMoveVector();
    player.update(
      dt,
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
      }
    );

    if (elementSys) {
      elementSys.update(dt, enemyMgr.enemies, enemyMgr, player);
    }

    enemyMgr.update(dt, battleElapsed, player, {
      onToast: (msg) => ui.showToast(msg),
      onLevelUp: () => {
        pendingLevelUps += 1;
      },
      onElementOrb: (pts) => {
        if (elementSys && elementSys.addPoints(pts)) {
          pendingElementUps += 1;
        }
      },
      onChestOpened: (item) => {
        const rar = RARITIES[item.rarity];
        ui.showToast(`🎁 宝箱！ [${rar.label}] ${item.name} を獲得！`);
      },
    });

    processPendingModals();

    // 勝敗チェック
    if (player.hp <= 0) {
      finishBattle(false);
    } else if (enemyMgr.bossDefeated) {
      if (victoryDelayTimer < 0) {
        victoryDelayTimer = 1.1;
        ui.showToast("✨ BOSS撃破！！ 宝箱を回収しています...");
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
    renderBattleFrame(STAGES[currentStageIndex]);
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
  player.draw(ctx, 2); // 32x40 を 2倍（64x80）でくっきり描画
  if (elementSys) elementSys.drawTopEffects(ctx, player);

  ctx.restore();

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
function setupTitleScreen() {
  const titleScreen = document.getElementById("title-screen");
  if (!titleScreen) {
    enterCamp();
    return { arm: () => {} };
  }

  let armed = false;
  let dismissed = false;

  const dismissTitle = () => {
    if (!armed || dismissed || mode !== "TITLE") return;
    dismissed = true;
    titleScreen.removeEventListener("pointerdown", onTitlePointer);
    titleScreen.removeEventListener("click", onTitlePointer);
    window.removeEventListener("keydown", onTitleKeyDown);

    sound.init();
    sound.playEquip();
    titleScreen.classList.add("is-fading-out");
    enterCamp();
    setTimeout(() => {
      titleScreen.classList.add("hidden");
    }, 420);
  };

  const onTitlePointer = (e) => {
    e.preventDefault();
    dismissTitle();
  };

  const onTitleKeyDown = (e) => {
    if (e.code === "Enter" || e.code === "Space") {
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
  };
}

// ==================== 起動 ====================
initAppState();
ui.setMuteUI(appState.muted);
ui.setBgmUI(appState.bgmEnabled);
ui.setVolumeUI(appState.bgmVolume, appState.seVolume);
ui.showScreen("CAMP");
renderActiveCamp();
const titleCtrl = setupTitleScreen();
runSplashSequence(() => titleCtrl.arm());
onSpritesAssetsReady(() => {
  const st = getActiveState();
  spriteCache.rebuild(getVisualItemsMap(st), st.hairTheme || "sakura", true);
  if (mode === "CAMP" || mode === "TITLE") {
    renderActiveCamp();
  }
});
requestAnimationFrame(loop);
