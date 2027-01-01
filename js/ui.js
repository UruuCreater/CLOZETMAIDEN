// 拠点UI・装備比較・キャラプレビュー・バトルHUD・レベルアップ＆リザルトモーダル

import {
  SLOTS,
  SLOT_LABELS,
  RARITIES,
  WEAPON_TYPES,
  getItemCodexKey,
  getItemCodexCatalog,
  getEffectiveItemStats,
  getUpgradeCost,
  getSellPrice,
  getRerollCost,
  formatRandomOp,
} from "./items.js";
import { CHAR_W, CHAR_H, WALK_FRAME_COUNT, WALK_ANIM_FPS, HAIR_THEMES, getItemIconDataUrl } from "./sprites.js";
import { BASE_ELEMENTS, FUSION_ELEMENTS, ULTIMATE_ELEMENTS } from "./elements.js";
import { calculateEquipmentStats } from "./player.js";
import { STAGES } from "./stages.js";

// 実績（アチーブメント）＆報酬ゴールド定義
export const ACHIEVEMENTS = [
  {
    id: "kills_100",
    title: "駆け出しサバイバー",
    desc: "累計で敵を100体撃破する",
    reward: 120,
    check: (st) => (st.career?.totalKills || 0) >= 100,
    progress: (st) => `${Math.min(100, st.career?.totalKills || 0)} / 100`,
  },
  {
    id: "kills_500",
    title: "歴戦の乙女",
    desc: "累計で敵を500体撃破する",
    reward: 400,
    check: (st) => (st.career?.totalKills || 0) >= 500,
    progress: (st) => `${Math.min(500, st.career?.totalKills || 0)} / 500`,
  },
  {
    id: "clear_s1",
    title: "草原の覇者",
    desc: "Stage 1「はじまりの草原」をクリアする",
    reward: 150,
    check: (st) => (st.clearedStages || []).includes("meadow"),
  },
  {
    id: "clear_s2",
    title: "黄昏の森の守護者",
    desc: "Stage 2「黄昏の森」をクリアする",
    reward: 300,
    check: (st) => (st.clearedStages || []).includes("twilight_forest"),
  },
  {
    id: "clear_s3",
    title: "クリスタル竜殺し",
    desc: "Stage 3「クリスタル洞窟」をクリアする",
    reward: 600,
    check: (st) => (st.clearedStages || []).includes("crystal_cave"),
  },
  {
    id: "first_fusion",
    title: "元素錬金術師",
    desc: "いずれかの2属性合成（氷・蒸気など）を覚醒させる",
    reward: 200,
    check: (st) => Object.keys(FUSION_ELEMENTS).some((id) => (st.discoveredElements || []).includes(id)),
  },
  {
    id: "first_ultimate",
    title: "理を超える者",
    desc: "全属性統合（星・創世・混沌のいずれか）を覚醒させる",
    reward: 500,
    check: (st) => Object.keys(ULTIMATE_ELEMENTS).some((id) => (st.discoveredElements || []).includes(id)),
  },
  {
    id: "upgrade_5",
    title: "名工の鍛冶",
    desc: "いずれかの装備を +5 以上に強化する",
    reward: 350,
    check: (st) => (st.career?.maxUpgrade || 0) >= 5 || (st.inventory || []).some((i) => (i.level || 0) >= 5),
  },
  {
    id: "get_legendary",
    title: "黄金の輝き",
    desc: "Legendary装備を所持する",
    reward: 450,
    check: (st) => (st.inventory || []).some((i) => i.rarity === "legendary"),
  },
  {
    id: "endless_180",
    title: "星屑の旅人",
    desc: "Stage 4（エンドレス）で3分（180秒）以上生存する",
    reward: 800,
    check: (st) => (st.career?.endlessBestSec || 0) >= 180,
    progress: (st) => `${Math.floor(st.career?.endlessBestSec || 0)}秒 / 180秒`,
  },
];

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
    this.selectedItemId = null;
    this.previewPose = "idle"; // idle | walk
    this.previewFacing = 1;
    this.codexTab = "elements";

    // DOM参照
    this.campScreen = document.getElementById("camp-screen");
    this.battleHud = document.getElementById("battle-hud");
    this.levelupModal = document.getElementById("levelup-modal");
    this.elementModal = document.getElementById("element-modal");
    this.resultModal = document.getElementById("result-modal");
    this.pauseModal = document.getElementById("pause-modal");
    this.codexModal = document.getElementById("codex-modal");
    this.settingsModal = document.getElementById("settings-modal");
    this.elSettingsSaveText = document.getElementById("settings-save-text");
    this.elSettingsStatus = document.getElementById("settings-status");
    this.elImportFileInput = document.getElementById("input-import-file");
    this.elSettingsBgmVol = document.getElementById("range-settings-bgm-vol");
    this.elSettingsBgmVolVal = document.getElementById("val-settings-bgm-vol");
    this.elSettingsSeVol = document.getElementById("range-settings-se-vol");
    this.elSettingsSeVolVal = document.getElementById("val-settings-se-vol");

    this.previewCanvas = document.getElementById("preview-canvas");
    this.previewCtx = this.previewCanvas.getContext("2d");

    this.elCampGold = document.getElementById("camp-gold");
    this.elHairPicker = document.getElementById("hair-picker");
    this.elPresetBar = document.getElementById("preset-bar");
    this.elCodexBadge = document.getElementById("codex-badge");
    this.elCodexBody = document.getElementById("codex-body");
    this.elPauseStats = document.getElementById("pause-stats");
    this.elPauseElements = document.getElementById("pause-elements");
    this.elEquippedSlots = document.getElementById("equipped-slots");
    this.elCampStats = document.getElementById("camp-stats");
    this.elWeaponInfo = document.getElementById("camp-weapon-info");
    this.elInvCount = document.getElementById("inv-count");
    this.elInvList = document.getElementById("inventory-list");
    this.elItemDetail = document.getElementById("item-detail");
    this.elStageSelect = document.getElementById("stage-select");
    this.elStageDesc = document.getElementById("stage-desc");
    this.elDebugBtn = document.getElementById("btn-debug-wardrobe");
    this.elDebugBar = document.getElementById("debug-wardrobe-bar");
    this.elDebugSeriesSelect = document.getElementById("debug-series-select");
    this.elBulkSellBtn = document.getElementById("btn-bulk-sell");
    this.elLayeredCountBadge = document.getElementById("layered-count-badge");
    this.debugActive = false;
    this.codexPaletteChoices = {}; // entry.key -> selected paletteIndex for layered preview/apply

    // HUD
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
    this.elBossWrap = document.getElementById("boss-bar-wrap");
    this.elBossName = document.getElementById("boss-name");
    this.elBossHpBar = document.getElementById("boss-hp-bar");
    this.elToastContainer = document.getElementById("battle-toast-container");

    // モーダル
    this.elLevelupChoices = document.getElementById("levelup-choices");
    this.elElementChoices = document.getElementById("element-choices");
    this.elResultTitle = document.getElementById("result-title");
    this.elResultSubtitle = document.getElementById("result-subtitle");
    this.elResultSummary = document.getElementById("result-summary");
    this.elResultLootList = document.getElementById("result-loot-list");

    this.bindEvents();
  }

  bindEvents() {
    // プレビューモーション切替（待機 → 歩行 → 攻撃）
    const btnPose = document.getElementById("btn-preview-pose");
    const poseOrder = ["idle", "walk", "attack"];
    const poseLabels = { idle: "待機", walk: "歩行", attack: "攻撃" };
    btnPose.addEventListener("click", () => {
      const nextIdx = (poseOrder.indexOf(this.previewPose) + 1) % poseOrder.length;
      this.previewPose = poseOrder[nextIdx];
      btnPose.textContent = `モーション: ${poseLabels[this.previewPose]}`;
    });

    document.getElementById("btn-preview-flip").addEventListener("click", () => {
      this.previewFacing *= -1;
    });

    // 重ね着設定ボタン（装備図鑑タブを直接開く）
    document.getElementById("btn-open-layered")?.addEventListener("click", () => {
      this.cb.onOpenCodex("items");
    });

    // 部位フィルタ
    document.getElementById("slot-filter").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      this.filterSlot = btn.dataset.slot;
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      this.cb.onRefreshCamp();
    });

    // ステージ選択
    this.elStageSelect.addEventListener("change", () => {
      this.updateStageDesc();
    });

    // 出撃
    document.getElementById("btn-sortie").addEventListener("click", () => {
      const idx = Number(this.elStageSelect.value) || 0;
      this.cb.onStartBattle(idx);
    });

    // サウンドミュート＆BGM（バトルHUD・設定モーダル）
    document.getElementById("btn-mute-battle")?.addEventListener("click", () => this.cb.onToggleMute());
    document.getElementById("btn-settings-mute")?.addEventListener("click", () => this.cb.onToggleMute());
    document.getElementById("btn-settings-bgm")?.addEventListener("click", () => this.cb.onToggleBgm());

    this.elSettingsBgmVol?.addEventListener("input", (e) => {
      const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      if (this.elSettingsBgmVolVal) this.elSettingsBgmVolVal.textContent = `${pct}%`;
      this.cb.onChangeBgmVolume?.(pct / 100);
    });
    this.elSettingsSeVol?.addEventListener("input", (e) => {
      const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      if (this.elSettingsSeVolVal) this.elSettingsSeVolVal.textContent = `${pct}%`;
      this.cb.onChangeSeVolume?.(pct / 100, false);
    });
    this.elSettingsSeVol?.addEventListener("change", (e) => {
      const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      this.cb.onChangeSeVolume?.(pct / 100, true);
    });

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
      this.codexModal.classList.add("hidden");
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

    // セーブ初期化
    document.getElementById("btn-reset-save").addEventListener("click", () => {
      if (confirm("セーブデータを初期化して最初から始めますか？")) {
        this.cb.onResetSave();
      }
    });

    // 不要装備の一括売却
    document.getElementById("btn-bulk-sell")?.addEventListener("click", () => {
      this.cb.onBulkSell();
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
      if (confirm("バトルを中断して拠点へ戻りますか？（獲得したゴールドと宝箱は持ち帰れます）")) {
        this.cb.onRetreatBattle();
      }
    });

    // リザルトボタン
    document.getElementById("btn-result-camp").addEventListener("click", () => this.cb.onReturnCamp());
    document.getElementById("btn-result-retry").addEventListener("click", () => this.cb.onRetryBattle());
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
    const settingsBtn = document.getElementById("btn-settings-mute");
    if (settingsBtn) {
      settingsBtn.textContent = muted ? "🔇 OFF" : "🔊 ON";
      settingsBtn.classList.toggle("primary", !muted);
    }
  }

  setBgmUI(enabled) {
    const settingsBtn = document.getElementById("btn-settings-bgm");
    if (settingsBtn) {
      settingsBtn.textContent = enabled ? "🎵 BGM ON" : "🎵 BGM OFF";
      settingsBtn.classList.toggle("primary", enabled);
    }
  }

  setVolumeUI(bgmVolume, seVolume) {
    const bgmPct = Math.round(Math.max(0, Math.min(1, Number(bgmVolume ?? 1))) * 100);
    const sePct = Math.round(Math.max(0, Math.min(1, Number(seVolume ?? 1))) * 100);
    if (this.elSettingsBgmVol) this.elSettingsBgmVol.value = String(bgmPct);
    if (this.elSettingsBgmVolVal) this.elSettingsBgmVolVal.textContent = `${bgmPct}%`;
    if (this.elSettingsSeVol) this.elSettingsSeVol.value = String(sePct);
    if (this.elSettingsSeVolVal) this.elSettingsSeVolVal.textContent = `${sePct}%`;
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
    this.resultModal.classList.toggle("hidden", mode !== "RESULT");
  }

  // ==================== 拠点（CAMP）描画 ====================
  renderCamp(state, equippedItems, opts = {}) {
    const isDebug = Boolean(opts.debugActive);
    this.debugActive = isDebug;
    this.elCampGold.textContent = state.gold.toLocaleString();
    this.elInvCount.textContent = state.inventory.length;
    this.elBulkSellBtn?.classList.toggle("hidden", isDebug);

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

    // 1. ステージ選択肢
    const prevVal = this.elStageSelect.value;
    const clearedSet = new Set(state.clearedStages || []);
    this.elStageSelect.innerHTML = "";
    STAGES.forEach((st, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      const locked = idx > state.unlockedStageIndex;
      const isCleared = clearedSet.has(st.id);
      opt.disabled = locked;
      opt.textContent = locked
        ? `🔒 ${st.name}（前ステージクリアで解放）`
        : `${isCleared ? "★ " : ""}${st.name}`;
      this.elStageSelect.appendChild(opt);
    });
    if (prevVal !== "" && Number(prevVal) <= state.unlockedStageIndex) {
      this.elStageSelect.value = prevVal;
    }
    this.updateStageDesc();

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
        layeredHtml = `<span class="equip-slot-layered">✨ 見た目: ${visualItem.name}</span>`;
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

    // 3. 合算ステータス＆武器特徴
    const stats = calculateEquipmentStats(equippedItems);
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
    this.elWeaponInfo.innerHTML = `
      <strong>武器タイプ: ${wt.name}</strong>（リーチ ${stats.reach}px / 間隔 ${stats.attackInterval}s）<br/>
      ${wt.desc}
    `;

    // 4. インベントリ一覧
    const equippedIdSet = new Set(Object.values(state.equipped));
    const filtered = state.inventory
      .filter((it) => this.filterSlot === "all" || it.slot === this.filterSlot)
      .sort((a, b) => {
        const ae = equippedIdSet.has(a.id) ? 1 : 0;
        const be = equippedIdSet.has(b.id) ? 1 : 0;
        if (ae !== be) return be - ae;
        const order = ["legendary", "epic", "rare", "uncommon", "common"];
        return order.indexOf(a.rarity) - order.indexOf(b.rarity);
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
      const iconUrl = getItemIconDataUrl(item);
      const thumbHtml = iconUrl
        ? `<div class="item-card-thumb"><img src="${iconUrl}" alt="${item.name}" /></div>`
        : "";
      card.innerHTML = `
        ${thumbHtml}
        <div class="item-card-info">
          <span class="item-card-slot">${SLOT_LABELS[item.slot]}・${RARITIES[item.rarity].label}</span>
          <span class="item-card-name text-${item.rarity}">${lockPrefix}${item.name}${lvText}</span>
          <span class="item-card-sub">${subText}</span>
        </div>
      `;
      card.addEventListener("click", () => {
        this.selectedItemId = item.id;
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
      weaponExtraHtml = `
        <div class="stat-row"><span>武器種</span><span>${wt.name}</span></div>
        <div class="stat-row"><span>リーチ</span><span>${wt.reach}px</span></div>
        <div class="stat-row"><span>基本間隔</span><span>${wt.attackInterval}s</span></div>
      `;
    }

    // ランダムOP
    const opsHtml =
      item.randomOps && item.randomOps.length > 0
        ? `<div class="detail-ops">${item.randomOps.map((op) => `<div>✦ ${formatRandomOp(op)}</div>`).join("")}</div>`
        : "";

    const canUnequip = isEquipped && item.slot !== "weapon";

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
      <div class="detail-actions">
        ${
          canUnequip
            ? `<button id="btn-detail-unequip" class="pixel-btn">👚 装備を外す（インナー）</button>`
            : `<button id="btn-detail-equip" class="pixel-btn primary" ${isEquipped ? "disabled" : ""}>
                ${isEquipped ? "装備中" : "👗 装備する（着せ替え）"}
              </button>`
        }
        ${
          isDebug
            ? `<div class="debug-detail-hint">🧪 デバッグ試着中（強化・売却は無効）</div>`
            : `<button id="btn-detail-upgrade" class="pixel-btn gold" ${state.gold < upCost ? "disabled" : ""}>
                🔨 強化 +${(item.level || 0) + 1}（${upCost} G）
              </button>
              ${
                canReroll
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
    document.getElementById("btn-detail-upgrade")?.addEventListener("click", () => this.cb.onUpgradeItem(item.id));
    document.getElementById("btn-detail-reroll")?.addEventListener("click", () => this.cb.onRerollItem(item.id));
    document.getElementById("btn-detail-lock")?.addEventListener("click", () => this.cb.onToggleLockItem(item.id));
    document.getElementById("btn-detail-sell")?.addEventListener("click", () => this.cb.onSellItem(item.id));
  }

  updateStageDesc() {
    const idx = Number(this.elStageSelect.value) || 0;
    const st = STAGES[idx] || STAGES[0];
    this.elStageDesc.textContent = st.desc;
  }

  // 拠点の32x40高頭身キャラクター拡大プレビュー描画
  renderPreview(spriteCache, animTime, weaponType = "sword") {
    const ctx = this.previewCtx;
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    // 足元のスポットライト影（歩行時は歩幅に合わせてわずかに伸縮）
    const walkFrameIdx = Math.floor(animTime * WALK_ANIM_FPS) % WALK_FRAME_COUNT;
    const walkPhase = (walkFrameIdx / WALK_FRAME_COUNT) * Math.PI * 2;
    const walkStride = Math.cos(walkPhase);
    const shadowRx = this.previewPose === "walk" ? 44 + Math.abs(walkStride) * 6 : 44;
    ctx.fillStyle = "rgba(255, 196, 224, 0.16)";
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 10, shadowRx, 9, 0, 0, Math.PI * 2);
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

    if (this.previewPose === "walk") {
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

    // 武器プレビュー（右手位置に保持、大剣・槍はやや大きめ表示）
    const wSize = 18 * scale;
    const wScale = weaponType === "greatsword" ? 1.2 : weaponType === "spear" ? 1.15 : 1.0;
    ctx.save();
    ctx.imageSmoothingEnabled = spriteCache.usingPng;
    ctx.translate(handX + thrustOffset, handY);
    ctx.rotate(weaponAngle);
    ctx.drawImage(
      spriteCache.weaponCanvas,
      -wSize * 0.24 * wScale,
      -wSize * 0.76 * wScale,
      wSize * wScale,
      wSize * wScale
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
      this.elHudElemText.textContent = `属性 ${elementSys.points} / ${elementSys.nextPoints}`;

      const activeElems = elementSys.getActiveList();
      const key = activeElems.map((a) => `${a.def.id}:${a.level}`).join(",");
      if (this._lastElemBadgeKey !== key) {
        this._lastElemBadgeKey = key;
        this.elHudElements.innerHTML = activeElems
          .map(
            (a) =>
              `<span class="elem-chip ${a.def.isUltimate ? "ultimate" : a.def.isFusion ? "fusion" : ""}" style="border-color:${a.def.color}">
                ${a.def.icon}${a.def.name} Lv.${a.level}
              </span>`
          )
          .join("");
      }
    }

    const mm = String(Math.floor(elapsedTime / 60)).padStart(2, "0");
    const ss = String(Math.floor(elapsedTime % 60)).padStart(2, "0");
    this.elHudTimer.textContent = `${mm}:${ss}`;

    this.elHudKills.textContent = enemyMgr.kills;
    this.elHudGold.textContent = enemyMgr.goldEarned;
    this.elHudChests.textContent = enemyMgr.lootEarned.length;

    // ボスHPバー
    const boss = enemyMgr.bossRef;
    if (boss && !boss.dead) {
      this.elBossWrap.classList.remove("hidden");
      this.elBossName.textContent = boss.name || "👑 BOSS";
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

  showLevelUpModal(choices, onSelect) {
    this.elLevelupChoices.innerHTML = "";
    for (const ch of choices) {
      const card = document.createElement("button");
      card.className = "choice-card";
      card.innerHTML = `
        <div class="choice-icon">${ch.icon}</div>
        <div class="choice-title">${ch.title}</div>
        <div class="choice-desc">${ch.desc}</div>
      `;
      card.addEventListener("click", () => onSelect(ch));
      this.elLevelupChoices.appendChild(card);
    }
    this.showScreen("LEVELUP");
  }

  showElementModal(choices, onSelect) {
    const isAllUltimate = choices.length > 0 && choices.every((c) => c.isUltimate);
    const titleEl = this.elementModal.querySelector(".modal-title");
    const subEl = this.elementModal.querySelector(".modal-subtitle");
    if (titleEl && subEl) {
      if (isAllUltimate) {
        titleEl.textContent = "👑 全属性統合・究極覚醒！ 👑";
        subEl.textContent = "四大元素をすべて極めました！究極の魔法系統を1つ選んでください";
      } else {
        titleEl.textContent = "🔮 属性覚醒！ 🔮";
        subEl.textContent = "武器に付与・強化する属性を1つ選んでください（2属性で合成、4属性で究極覚醒！）";
      }
    }

    this.elElementChoices.innerHTML = "";
    for (const ch of choices) {
      const card = document.createElement("button");
      const extraClass = ch.isUltimate ? "ultimate-choice" : ch.isFusion ? "fusion-choice" : "";
      card.className = `choice-card ${extraClass}`;
      card.style.borderColor = ch.isUltimate ? "#fef08a" : ch.isFusion ? "#fde047" : ch.def.color;
      card.innerHTML = `
        <div class="choice-badge">${ch.badge}</div>
        <div class="choice-icon">${ch.def.icon}</div>
        <div class="choice-title" style="color:${ch.def.color}">${ch.title}</div>
        <div class="choice-desc">${ch.desc}</div>
      `;
      card.addEventListener("click", () => onSelect(ch));
      this.elElementChoices.appendChild(card);
    }
    this.showScreen("ELEMENT_UP");
  }

  showResultModal({ cleared, elapsedTime, kills, gold, loot }) {
    this.elResultTitle.textContent = cleared ? "🎉 STAGE CLEAR! 🎉" : "💫 帰還しました";
    this.elResultSubtitle.textContent = cleared
      ? "ボスを撃破しました！戦利品を持って拠点へ帰りましょう！"
      : "獲得したゴールドと装備はすべて持ち帰れます。装備を整えて再挑戦しよう！";

    const mm = String(Math.floor(elapsedTime / 60)).padStart(2, "0");
    const ss = String(Math.floor(elapsedTime % 60)).padStart(2, "0");

    this.elResultSummary.innerHTML = `
      <div class="result-stat-box"><div class="result-stat-label">生存時間</div><div class="result-stat-val">${mm}:${ss}</div></div>
      <div class="result-stat-box"><div class="result-stat-label">討伐数</div><div class="result-stat-val">${kills}</div></div>
      <div class="result-stat-box"><div class="result-stat-label">獲得ゴールド</div><div class="result-stat-val">+${gold} G</div></div>
    `;

    if (loot.length === 0) {
      this.elResultLootList.innerHTML = `<p class="empty-hint">今回は装備ドロップがありませんでした</p>`;
    } else {
      this.elResultLootList.innerHTML = loot
        .map((it) => {
          const rar = RARITIES[it.rarity];
          return `
            <div class="loot-row" style="border-left-color: ${rar.colorHex}">
              <span class="text-${it.rarity}"><strong>${it.name}</strong>（${SLOT_LABELS[it.slot]}）</span>
              <span class="text-${it.rarity}">${rar.label}</span>
            </div>
          `;
        })
        .join("");
    }

    this.showScreen("RESULT");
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
      const layered = state.layered || {};

      let totalCount = 0;
      let unlockedCount = 0;
      for (const slot of SLOTS) {
        for (const entry of catalog[slot]) {
          totalCount++;
          if (discoveredItems.has(entry.key)) unlockedCount++;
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
        return `
          <div class="layered-slot-chip ${cur ? "active" : ""}">
            <span class="layered-slot-name"><strong>${SLOT_LABELS[slot]}</strong>: ${label}</span>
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
        `;
      }).join("");

      const sectionsHtml = SLOTS.map((slot) => {
        const entries = catalog[slot];
        const slotUnlocked = entries.filter((e) => discoveredItems.has(e.key)).length;
        const cards = entries
          .map((entry) => {
            const unlocked = discoveredItems.has(entry.key);
            const owned = ownedItems.has(entry.key);
            const curLayer = layered[slot];
            const isLayered = Boolean(curLayer && typeof curLayer === "object" && curLayer.key === entry.key);
            const pals = entry.palettes && entry.palettes.length > 0 ? entry.palettes : [entry.palette];
            const selectedPalIdx = isLayered
              ? (curLayer.paletteIndex || 0) % pals.length
              : (this.codexPaletteChoices[entry.key] || 0) % pals.length;
            const previewEntry = { ...entry, palette: pals[selectedPalIdx] || entry.palette };
            const iconUrl = getItemIconDataUrl(previewEntry);
            const thumbHtml = iconUrl
              ? `<div class="codex-item-thumb ${unlocked ? "" : "silhouette"}"><img src="${iconUrl}" alt="${unlocked ? entry.name : "未発見"}" /></div>`
              : "";

            let statsText = "バトルの宝箱から入手すると解放されます";
            if (unlocked) {
              if (entry.slot === "weapon" && entry.weaponType) {
                const wt = WEAPON_TYPES[entry.weaponType];
                statsText = `${wt.name} / 基本ATK ${wt.baseAtk} / リーチ ${wt.reach}px`;
              } else {
                statsText = Object.entries(entry.baseStats || {})
                  .map(([k, v]) => `${STAT_META[k]?.label || k} ${STAT_META[k]?.fmt(v) || v}`)
                  .join(" / ");
              }
            }

            const statusBadge = unlocked
              ? `<span class="codex-owned-tag ${isLayered ? "layered" : owned ? "owned" : ""}">${isLayered ? "✨ 重ね着中" : owned ? "所持中" : "入手済"}</span>`
              : "";

            // 色違いスウォッチ＆重ね着適用ボタン（図鑑登録済みのみ表示）
            let layeredActionHtml = "";
            if (unlocked) {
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
              <div class="codex-summary" style="margin:0;">👗 装備収集率: <strong>${unlockedCount} / ${totalCount}</strong>（${pct}%）</div>
              <button id="btn-codex-clear-layered" class="pixel-btn tiny danger" ${activeLayeredCount === 0 ? "disabled" : ""}>✕ 重ね着をすべて解除</button>
            </div>
            <div class="codex-layered-hint">✨ 図鑑に登録された装備の見た目だけをステータスそのまま重ね着できます（色ドットで色違い選択可）</div>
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
        // 右手付近に武器プレビューも重ねる
        pctx.save();
        pctx.imageSmoothingEnabled = spriteCache.usingPng;
        pctx.translate(92, 106);
        pctx.rotate(0.22);
        pctx.drawImage(spriteCache.weaponCanvas, -14, -44, 58, 58);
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
      this.elCodexBody.innerHTML = "";
      for (const ach of ACHIEVEMENTS) {
        const ok = ach.check(state);
        const isClaimed = claimed.has(ach.id);
        const row = document.createElement("div");
        row.className = `ach-row ${ok ? "done" : ""}`;
        const progText = ach.progress ? `（${ach.progress(state)}）` : "";
        row.innerHTML = `
          <div class="ach-info">
            <div class="ach-title">${isClaimed ? "✅" : ok ? "🏆" : "⬜"} ${ach.title}</div>
            <div class="ach-desc">${ach.desc}${progText}</div>
          </div>
          <div>
            ${
              isClaimed
                ? `<span class="pixel-btn tiny" style="opacity:0.6;pointer-events:none;">受取済</span>`
                : ok
                  ? `<button class="pixel-btn small gold" data-claim="${ach.id}">🎁 +${ach.reward} G</button>`
                  : `<span style="font-size:11px;color:#c8b6d9;">報酬 ${ach.reward}G</span>`
            }
          </div>
        `;
        row.querySelector("[data-claim]")?.addEventListener("click", () => this.cb.onClaimAchievement(ach.id));
        this.elCodexBody.appendChild(row);
      }
    }
  }
}
