// localStorage セーブ・ロード管理

const SAVE_KEY = "clozet_maiden_save_v1";
const LEGACY_SAVE_KEY = "pixel_maiden_survivors_save_v1";

export function loadSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || !Array.isArray(data.inventory)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

const VALID_SLOTS = new Set(["weapon", "head", "body", "arms", "waist", "feet"]);
const VALID_RARITIES = new Set(["common", "uncommon", "rare", "epic", "legendary"]);

export const PRESET_SLOT_COUNT = 10;

export function normalizePresets(raw) {
  const src = Array.isArray(raw) ? raw : [];
  const len = Math.max(PRESET_SLOT_COUNT, src.length);
  const out = new Array(len).fill(null);
  for (let i = 0; i < src.length; i++) {
    out[i] = src[i] && typeof src[i] === "object" ? src[i] : null;
  }
  return out;
}

function clampVolume(v, fallback = 1) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function buildSavePayload(state) {
  return {
    version: 3,
    gold: Math.max(0, Math.floor(Number(state.gold) || 0)),
    unlockedStageIndex: Math.max(0, Math.floor(Number(state.unlockedStageIndex) || 0)),
    lastStageIndex: Math.max(0, Math.floor(Number(state.lastStageIndex) || 0)),
    clearedStages: Array.isArray(state.clearedStages) ? state.clearedStages : [],
    equipped: state.equipped && typeof state.equipped === "object" ? state.equipped : {},
    inventory: Array.isArray(state.inventory) ? state.inventory : [],
    hairTheme: state.hairTheme || "sakura",
    presets: normalizePresets(state.presets),
    discoveredElements: Array.isArray(state.discoveredElements) ? state.discoveredElements : [],
    discoveredItems: Array.isArray(state.discoveredItems) ? state.discoveredItems : [],
    mirageThreads: Math.max(0, Math.floor(Number(state.mirageThreads) || 0)),
    epicDiscoveredItems: Array.isArray(state.epicDiscoveredItems) ? state.epicDiscoveredItems : [],
    unlockedLayeredItems: Array.isArray(state.unlockedLayeredItems) ? state.unlockedLayeredItems : [],
    layered: state.layered && typeof state.layered === "object" ? state.layered : {},
    career: state.career || {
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
      usedHairThemes: [state.hairTheme || "sakura"],
      rerollCount: 0,
      totalUpgrades: 0,
      totalSells: 0,
      maxGoldHeld: Math.max(0, Math.floor(Number(state.gold) || 0)),
      seriesSetAchieved: false,
      usedLayered: false,
      fullLayeredAchieved: false,
    },
    claimedAchievements: Array.isArray(state.claimedAchievements) ? state.claimedAchievements : [],
    disabledAchievementPassives: Array.isArray(state.disabledAchievementPassives)
      ? state.disabledAchievementPassives.filter((id) => typeof id === "string")
      : [],
    muted: Boolean(state.muted),
    bgmEnabled: state.bgmEnabled ?? true,
    bgmVolume: clampVolume(state.bgmVolume, 1),
    seVolume: clampVolume(state.seVolume, 1),
    showReachCircle: state.showReachCircle ?? true,
    difficulty:
      state.difficulty === "hard" || state.difficulty === "endless"
        ? state.difficulty
        : state.hardMode
          ? "hard"
          : "normal",
    hardMode: state.difficulty ? state.difficulty === "hard" : Boolean(state.hardMode),
    clearedHardStages: Array.isArray(state.clearedHardStages) ? state.clearedHardStages : [],
  };
}

export function saveGameData(state) {
  try {
    const payload = buildSavePayload(state);
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || "save_failed" };
  }
}

export function exportSaveDataJson(state) {
  return JSON.stringify(buildSavePayload(state), null, 2);
}

export function parseAndValidateSaveData(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { ok: false, error: "セーブデータのJSONが入力されていません。" };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "JSONの形式が正しくありません。文字列を確認してください。" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "セーブデータの形式が不正です。" };
  }
  if (!Array.isArray(parsed.inventory)) {
    return { ok: false, error: "装備データ（inventory）が見つかりません。" };
  }
  for (const item of parsed.inventory) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.id !== "string" ||
      !VALID_SLOTS.has(item.slot) ||
      typeof item.name !== "string" ||
      !VALID_RARITIES.has(item.rarity)
    ) {
      return { ok: false, error: "装備データ内に不正なアイテムが含まれています。" };
    }
  }
  if (parsed.equipped !== undefined && (!parsed.equipped || typeof parsed.equipped !== "object" || Array.isArray(parsed.equipped))) {
    return { ok: false, error: "装備中データ（equipped）の形式が不正です。" };
  }
  if (parsed.gold !== undefined && (typeof parsed.gold !== "number" || !Number.isFinite(parsed.gold) || parsed.gold < 0)) {
    return { ok: false, error: "所持ゴールドの値が不正です。" };
  }
  return { ok: true, data: buildSavePayload(parsed) };
}

export function clearSaveData() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    // noop
  }
}
