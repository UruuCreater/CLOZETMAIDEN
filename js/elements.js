// ステージ内限定の属性付与・同属性強化・合成属性システム

import { sound } from "./audio.js?v=0.3.0";

// ==================== 基本4属性 ====================
export const BASE_ELEMENTS = {
  fire: {
    id: "fire",
    name: "火",
    icon: "🔥",
    color: "#fb7185",
    glow: "#ff6b35",
    isFusion: false,
    desc: (lv) =>
      `敵を炎上（継続ダメージ）させ、命中時に火炎爆発（威力+${Math.round(35 + lv * 22)}% / 範囲${38 + lv * 10}px）。`,
  },
  water: {
    id: "water",
    name: "水",
    icon: "💧",
    color: "#38bdf8",
    glow: "#0ea5e9",
    isFusion: false,
    desc: (lv) =>
      `命中時に水波紋で周囲をスロー（-${Math.min(55, 25 + lv * 8)}%）＋攻撃時HP微回復（+${1 + lv}）。`,
  },
  wind: {
    id: "wind",
    name: "風",
    icon: "🍃",
    color: "#4ade80",
    glow: "#22c55e",
    isFusion: false,
    desc: (lv) =>
      `攻撃時に貫通かまいたちを${1 + Math.floor(lv / 2)}発追加発射＋攻撃速度 +${lv * 10}%。`,
  },
  thunder: {
    id: "thunder",
    name: "雷",
    icon: "⚡",
    color: "#fde047",
    glow: "#facc15",
    isFusion: false,
    desc: (lv) =>
      `命中した敵から周囲${1 + lv}体へ連鎖落雷（チェインライトニング）が飛び火する。`,
  },
};

// ==================== 合成6属性（基本4属性の全組み合わせ 4C2） ====================
export const FUSION_ELEMENTS = {
  ice: {
    id: "ice",
    name: "氷",
    icon: "❄️",
    color: "#7dd3fc",
    glow: "#e0f2fe",
    isFusion: true,
    recipe: ["water", "wind"],
    recipeLabel: "💧水 × 🍃風",
    desc: (lv) =>
      `敵を${(1.2 + lv * 0.45).toFixed(1)}秒間「凍結」させ、周囲へ${3 + lv}本の氷柱シャードを飛散！`,
  },
  steam: {
    id: "steam",
    name: "蒸気",
    icon: "💨",
    color: "#e2e8f0",
    glow: "#bae6fd",
    isFusion: true,
    recipe: ["fire", "water"],
    recipeLabel: "🔥火 × 💧水",
    desc: (lv) =>
      `命中地点に高熱スチーム雲（半径${58 + lv * 14}px）を展開。継続ダメージ＋被ダメ+${20 + lv * 8}%！`,
  },
  blazestorm: {
    id: "blazestorm",
    name: "爆炎竜巻",
    icon: "🌪️",
    color: "#fb923c",
    glow: "#ef4444",
    isFusion: true,
    recipe: ["fire", "wind"],
    recipeLabel: "🔥火 × 🍃風",
    desc: (lv) =>
      `攻撃時に敵を巻き込み燃やす炎の竜巻（${lv >= 3 ? 2 : 1}基）を召喚し連続多段ヒット！`,
  },
  plasma: {
    id: "plasma",
    name: "プラズマ",
    icon: "☄️",
    color: "#f472b6",
    glow: "#fde047",
    isFusion: true,
    recipe: ["fire", "thunder"],
    recipeLabel: "🔥火 × ⚡雷",
    desc: (lv) =>
      `高圧プラズマ雷柱が落下し大範囲爆発（半径${66 + lv * 15}px）＋強ノックバック！`,
  },
  tempest: {
    id: "tempest",
    name: "嵐雷",
    icon: "⛈️",
    color: "#60a5fa",
    glow: "#c084fc",
    isFusion: true,
    recipe: ["water", "thunder"],
    recipeLabel: "💧水 × ⚡雷",
    desc: (lv) =>
      `近くの敵${1 + lv}体へ雷撃ストームを投下しスロー付与。`,
  },
  galebolt: {
    id: "galebolt",
    name: "疾風雷鳴",
    icon: "⚡",
    color: "#a3e635",
    glow: "#fde047",
    isFusion: true,
    recipe: ["wind", "thunder"],
    recipeLabel: "🍃風 × ⚡雷",
    desc: (lv) =>
      `攻撃ごとに雷刃ウェーブを放射発射＋移動速度+${lv * 10}%＆攻撃速度+${lv * 12}%！`,
  },
};

// ==================== 全属性合成（究極3系統：火×水×風×雷） ====================
export const ULTIMATE_ELEMENTS = {
  astral: {
    id: "astral",
    name: "星（アストラル）",
    category: "宇宙・星系 / 銀河（コスモ）",
    icon: "🌌",
    color: "#a78bfa",
    glow: "#fde047",
    isFusion: true,
    isUltimate: true,
    recipe: ["fire", "water", "wind", "thunder"],
    recipeLabel: "🔥×💧×🍃×⚡ 全属性統合",
    desc: (lv) =>
      `周囲を周回する星屑衛星（${2 + lv}基）を展開し、攻撃時に敵群へ銀河の流星雨（${2 + lv}発）を降らせる！`,
  },
  genesis: {
    id: "genesis",
    name: "創世（ジェネシス）",
    category: "根源・神話系 / エーテル（霊素）",
    icon: "✨",
    color: "#fef08a",
    glow: "#ffffff",
    isFusion: true,
    isUltimate: true,
    recipe: ["fire", "water", "wind", "thunder"],
    recipeLabel: "🔥×💧×🍃×⚡ 全属性統合",
    desc: (lv) =>
      `全弱点を突く万能エーテル弾＆周期的な創世波動（敵弾消去＋HP回復＋周囲大ダメージ）＋全能力大幅UP！`,
  },
  chaos: {
    id: "chaos",
    name: "混沌（カオス）",
    category: "破壊・闇系 / 虚無（ヴォイド）",
    icon: "🕳️",
    color: "#e879f9",
    glow: "#7e22ce",
    isFusion: true,
    isUltimate: true,
    recipe: ["fire", "water", "wind", "thunder"],
    recipeLabel: "🔥×💧×🍃×⚡ 全属性統合",
    desc: (lv) =>
      `命中地点に敵を吸い込む虚無ブラックホール（半径${72 + lv * 14}px）を生成！全状態異常付与＆重力崩壊大爆発！`,
  },
};

export const ALL_ELEMENTS = { ...BASE_ELEMENTS, ...FUSION_ELEMENTS, ...ULTIMATE_ELEMENTS };

export class ElementSystem {
  constructor() {
    this.points = 0;
    this.nextPoints = 6;
    this.tier = 0; // 属性強化した回数
    this.levels = {}; // { fire: 2, water: 1, ice: 1, ... }
    this.primaryElement = null; // 最後に強化・覚醒した属性（武器カラー演出用）

    // バトル空間上の属性エフェクト＆フィールドオブジェクト
    this.projectiles = []; // かまいたち、氷柱、雷刃、エーテル弾など
    this.tornadoes = []; // 爆炎竜巻
    this.clouds = []; // 蒸気雲
    this.blackHoles = []; // 混沌（カオス）：虚無ブラックホール
    this.orbitAngle = 0; // 星（アストラル）：星屑衛星の回転角
    this.orbitTickTimer = 0;
    this.genesisWaveTimer = 1.6; // 創世（ジェネシス）：周期波動タイマー
    this.vfx = []; // 火炎爆発、水波紋、チェインライトニング線、プラズマ柱、嵐雷、流星、創世波動など

    this.internalCooldowns = {
      fireBurst: 0,
      waterSplash: 0,
      thunderChain: 0,
      iceShatter: 0,
      steamCloud: 0,
      plasmaStrike: 0,
      tempestStrike: 0,
      waterHeal: 0,
      astralMeteor: 0,
      chaosHole: 0,
    };
  }

  getLevel(id) {
    return this.levels[id] || 0;
  }

  getActiveList() {
    return Object.entries(this.levels)
      .filter(([, lv]) => lv > 0)
      .map(([id, lv]) => ({ def: ALL_ELEMENTS[id], level: lv }))
      .sort(
        (a, b) =>
          Number(Boolean(b.def.isUltimate)) - Number(Boolean(a.def.isUltimate)) ||
          Number(b.def.isFusion) - Number(a.def.isFusion) ||
          b.level - a.level
      );
  }

  getWeaponTint() {
    if (!this.primaryElement || !ALL_ELEMENTS[this.primaryElement]) return null;
    return ALL_ELEMENTS[this.primaryElement];
  }

  // パッシブステータス補正（player.recalcStats() から参照）
  getStatBonuses() {
    const windLv = this.getLevel("wind");
    const galeLv = this.getLevel("galebolt");
    const genesisLv = this.getLevel("genesis");
    return {
      atkMult: 1 + genesisLv * 0.25,
      attackSpeed: windLv * 0.1 + galeLv * 0.12 + genesisLv * 0.15,
      moveSpeedMult: 1 + galeLv * 0.1 + genesisLv * 0.1,
    };
  }

  hasAllBaseElements() {
    return Object.keys(BASE_ELEMENTS).every((id) => this.getLevel(id) >= 2);
  }

  hasAnyUltimate() {
    return Object.keys(ULTIMATE_ELEMENTS).some((id) => this.getLevel(id) >= 1);
  }

  // 属性オーブ回収時：必要ポイントに達したら true を返す
  addPoints(amount = 1) {
    this.points += amount;
    if (this.points >= this.nextPoints) {
      this.points -= this.nextPoints;
      this.tier += 1;
      this.nextPoints = Math.round(6 + this.tier * 3.5 + this.tier * this.tier * 0.6);
      return true;
    }
    return false;
  }

  // 合成条件を満たしている合成属性一覧
  getAvailableFusions() {
    return Object.values(FUSION_ELEMENTS).filter((f) =>
      f.recipe.every((reqId) => this.getLevel(reqId) >= 1)
    );
  }

  // ランダム3択の属性強化候補を生成
  rollChoices() {
    // 全4基本属性を保持しており、まだ全属性合成を取得していない場合：
    // 究極3パターン（宇宙・根源・破壊）から選択！
    if (this.hasAllBaseElements() && !this.hasAnyUltimate()) {
      return Object.values(ULTIMATE_ELEMENTS).map((u) => this.makeChoiceObj(u));
    }

    const unlockedFusions = this.getAvailableFusions();
    const unlockedUltimates = this.hasAllBaseElements() ? Object.values(ULTIMATE_ELEMENTS) : [];
    const newFusions = unlockedFusions.filter((f) => this.getLevel(f.id) === 0);

    const choices = [];
    const pickedIds = new Set();

    // 取得済みの全属性合成がある場合は強化枠として高確率で混ぜる
    const ownedUltimates = unlockedUltimates.filter((u) => this.getLevel(u.id) > 0);
    if (ownedUltimates.length > 0 && Math.random() < 0.7) {
      const u = ownedUltimates[Math.floor(Math.random() * ownedUltimates.length)];
      choices.push(this.makeChoiceObj(u));
      pickedIds.add(u.id);
    }

    // 未取得の2属性合成が解放されている場合は1枠確定で提示
    if (newFusions.length > 0 && choices.length < 3) {
      const f = newFusions[Math.floor(Math.random() * newFusions.length)];
      choices.push(this.makeChoiceObj(f));
      pickedIds.add(f.id);
    }

    // 残りの候補プール：基本4属性 ＋ 解放済み合成属性 ＋ 全属性合成
    const pool = [...Object.values(BASE_ELEMENTS), ...unlockedFusions, ...unlockedUltimates].filter(
      (el) => !pickedIds.has(el.id)
    );

    pool.sort(() => Math.random() - 0.5);
    for (const el of pool) {
      if (choices.length >= 3) break;
      choices.push(this.makeChoiceObj(el));
      pickedIds.add(el.id);
    }

    return choices;
  }

  makeChoiceObj(def) {
    const curLv = this.getLevel(def.id);
    const nextLv = curLv + 1;
    let badge;
    if (def.isUltimate) {
      badge = curLv === 0 ? `👑 全属性合成・${def.category}` : `👑 究極強化 Lv.${curLv}→${nextLv}`;
    } else if (def.isFusion) {
      badge = curLv === 0 ? `✨ 合成覚醒 (${def.recipeLabel})` : `✨ 合成強化 (${def.recipeLabel})`;
    } else {
      badge = curLv === 0 ? "NEW 属性付与" : `Lv.${curLv} → Lv.${nextLv} 強化`;
    }

    // 合成レシピヒント（基本属性を取得した際に新しく解放される合成・究極覚醒を案内）
    const hints = [];
    if (!def.isFusion && !def.isUltimate && !this.hasAnyUltimate()) {
      if (curLv === 0) {
        const unlockedByThis = Object.values(FUSION_ELEMENTS).filter(
          (f) =>
            f.recipe.includes(def.id) &&
            this.getLevel(f.id) === 0 &&
            f.recipe.every((req) => req === def.id || this.getLevel(req) >= 1)
        );
        if (unlockedByThis.length > 0) {
          hints.push(`✨ 合成解放: ${unlockedByThis.map((f) => `${f.icon}${f.name}`).join(" / ")}`);
        }
      }
      if (nextLv === 2) {
        const otherReady = Object.keys(BASE_ELEMENTS).every(
          (id) => id === def.id || this.getLevel(id) >= 2
        );
        if (otherReady) {
          hints.push("👑 取得で【全属性統合・究極覚醒】解放！");
        }
      }
    }

    return {
      id: def.id,
      def,
      curLv,
      nextLv,
      isNew: curLv === 0,
      isFusion: def.isFusion,
      isUltimate: Boolean(def.isUltimate),
      title: def.isUltimate ? `${def.name} Lv.${nextLv}` : `${def.name}属性 Lv.${nextLv}`,
      badge,
      hints,
      desc: def.desc(nextLv),
    };
  }

  applyChoice(id) {
    this.levels[id] = (this.levels[id] || 0) + 1;
    this.primaryElement = id;
    sound.playLevelUp();
  }

  // ==================== 攻撃発動時の属性トリガー（風・爆炎竜巻・疾風雷鳴） ====================
  onPlayerAttack(player, aimAngle) {
    const atk = player.stats.atk;

    // 🍃 風：貫通かまいたち
    const windLv = this.getLevel("wind");
    if (windLv > 0) {
      const count = 1 + Math.floor(windLv / 2);
      const spreadStep = 0.2;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const ang = aimAngle + offset;
        this.projectiles.push({
          kind: "wind",
          sourceId: "wind",
          x: player.x + Math.cos(ang) * 18,
          y: player.y + Math.sin(ang) * 18,
          vx: Math.cos(ang) * (360 + windLv * 25),
          vy: Math.sin(ang) * (360 + windLv * 25),
          angle: ang,
          radius: 13 + windLv * 3,
          dmg: Math.round(atk * (0.45 + windLv * 0.16)),
          life: 0.55 + windLv * 0.08,
          maxLife: 0.55 + windLv * 0.08,
          color: BASE_ELEMENTS.wind.color,
          hitIds: new Set(),
          knockback: 75,
        });
      }
    }

    // 🌪️ 爆炎竜巻（火＋風）：敵を巻き込み燃やす竜巻召喚
    const blazeLv = this.getLevel("blazestorm");
    if (blazeLv > 0 && this.tornadoes.length < 3 + blazeLv) {
      const count = blazeLv >= 3 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i === 0 ? 0 : (Math.random() - 0.5) * 0.9);
        this.tornadoes.push({
          x: player.x + Math.cos(ang) * 26,
          y: player.y + Math.sin(ang) * 26,
          vx: Math.cos(ang) * 115,
          vy: Math.sin(ang) * 115,
          radius: 28 + blazeLv * 6,
          dmg: Math.round(atk * (0.38 + blazeLv * 0.15)),
          tickTimer: 0,
          life: 2.2 + blazeLv * 0.45,
          maxLife: 2.2 + blazeLv * 0.45,
          spin: 0,
          level: blazeLv,
        });
      }
    }

    // ⚡ 疾風雷鳴（風＋雷）：周囲へ放射する雷刃ウェーブ
    const galeLv = this.getLevel("galebolt");
    if (galeLv > 0) {
      const bolts = 2 + galeLv;
      for (let i = 0; i < bolts; i++) {
        const ang = aimAngle + (i - (bolts - 1) / 2) * 0.34;
        this.projectiles.push({
          kind: "galebolt",
          sourceId: "galebolt",
          x: player.x + Math.cos(ang) * 16,
          y: player.y + Math.sin(ang) * 16,
          vx: Math.cos(ang) * 450,
          vy: Math.sin(ang) * 450,
          angle: ang,
          radius: 12 + galeLv * 2,
          dmg: Math.round(atk * (0.52 + galeLv * 0.18)),
          life: 0.48 + galeLv * 0.06,
          maxLife: 0.48 + galeLv * 0.06,
          color: FUSION_ELEMENTS.galebolt.color,
          hitIds: new Set(),
          knockback: 90,
        });
      }
    }

    // ✨ 創世（ジェネシス）：全弱点を突く万能エーテル聖光弾（自動追尾）
    const genesisLv = this.getLevel("genesis");
    if (genesisLv > 0) {
      const count = 2 + genesisLv;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.45;
        this.projectiles.push({
          kind: "aether",
          sourceId: "genesis",
          x: player.x + Math.cos(ang) * 18,
          y: player.y + Math.sin(ang) * 18,
          vx: Math.cos(ang) * 340,
          vy: Math.sin(ang) * 340,
          angle: ang,
          radius: 11 + genesisLv * 2,
          dmg: Math.round(atk * (0.85 + genesisLv * 0.3)),
          life: 0.95,
          maxLife: 0.95,
          color: "#fef08a",
          hitIds: new Set(),
          knockback: 80,
          homing: true,
        });
      }
    }
  }

  // ==================== 敵命中時の属性トリガー ====================
  onWeaponHitEnemy(target, player, enemies, enemyMgr) {
    const atk = player.stats.atk;

    // 🔥 火：炎上 DoT ＋ 火炎爆発
    const fireLv = this.getLevel("fire");
    if (fireLv > 0) {
      target.burnTimer = Math.max(target.burnTimer || 0, 2.5 + fireLv * 0.6);
      target.burnDps = Math.max(target.burnDps || 0, Math.round(atk * (0.28 + fireLv * 0.14)));
      target.burnSource = "fire";

      if (this.internalCooldowns.fireBurst <= 0) {
        this.internalCooldowns.fireBurst = 0.14;
        const radius = 38 + fireLv * 10;
        const burstDmg = Math.round(atk * (0.35 + fireLv * 0.22));
        this.vfx.push({
          type: "ring",
          x: target.x,
          y: target.y,
          radius,
          color: "#ff6b35",
          innerColor: "#fde047",
          life: 0.24,
          maxLife: 0.24,
        });
        for (const e of enemies) {
          if (e.dead || e === target) continue;
          if (Math.hypot(e.x - target.x, e.y - target.y) <= radius + e.radius) {
            enemyMgr.damageEnemy(e, burstDmg, false, 0, 0, null, "fire");
            e.burnTimer = Math.max(e.burnTimer || 0, 2.0);
            e.burnDps = Math.max(e.burnDps || 0, Math.round(atk * 0.24));
            e.burnSource = "fire";
          }
        }
      }
    }

    // 💧 水：スロー波紋 ＋ 微HP回復
    const waterLv = this.getLevel("water");
    if (waterLv > 0) {
      target.slowTimer = Math.max(target.slowTimer || 0, 2.2 + waterLv * 0.5);
      target.slowPower = Math.max(target.slowPower || 0, Math.min(0.55, 0.25 + waterLv * 0.08));

      if (this.internalCooldowns.waterSplash <= 0) {
        this.internalCooldowns.waterSplash = 0.18;
        const radius = 48 + waterLv * 12;
        const splashDmg = Math.round(atk * (0.25 + waterLv * 0.12));
        this.vfx.push({
          type: "water_wave",
          x: target.x,
          y: target.y,
          radius,
          color: "#38bdf8",
          life: 0.28,
          maxLife: 0.28,
        });
        for (const e of enemies) {
          if (e.dead || e === target) continue;
          if (Math.hypot(e.x - target.x, e.y - target.y) <= radius + e.radius) {
            e.slowTimer = Math.max(e.slowTimer || 0, 2.0 + waterLv * 0.4);
            e.slowPower = Math.max(e.slowPower || 0, Math.min(0.55, 0.25 + waterLv * 0.08));
            enemyMgr.damageEnemy(e, splashDmg, false, 0, 0, null, "water");
          }
        }
      }

      if (this.internalCooldowns.waterHeal <= 0 && player.hp < player.stats.maxHp) {
        this.internalCooldowns.waterHeal = 4.0;
        const heal = Math.max(1, Math.ceil(waterLv * 0.6));
        player.hp = Math.min(player.stats.maxHp, player.hp + heal);
      }
    }

    // ⚡ 雷：チェインライトニング
    const thunderLv = this.getLevel("thunder");
    if (thunderLv > 0 && this.internalCooldowns.thunderChain <= 0) {
      this.internalCooldowns.thunderChain = 0.16;
      const maxChains = 1 + thunderLv;
      const chainRange = 125 + thunderLv * 20;
      const chainDmg = Math.round(atk * (0.45 + thunderLv * 0.18));

      const visited = new Set([target]);
      let prev = target;
      const points = [{ x: prev.x, y: prev.y }];

      for (let c = 0; c < maxChains; c++) {
        let next = null;
        let bestD = chainRange;
        for (const e of enemies) {
          if (e.dead || visited.has(e)) continue;
          const d = Math.hypot(e.x - prev.x, e.y - prev.y);
          if (d < bestD) {
            bestD = d;
            next = e;
          }
        }
        if (!next) break;
        visited.add(next);
        points.push({ x: next.x, y: next.y });
        enemyMgr.damageEnemy(next, chainDmg, false, 0, 0, null, "thunder");
        prev = next;
      }

      if (points.length > 1) {
        sound.playElement("thunder");
        this.vfx.push({
          type: "lightning",
          points,
          color: "#fde047",
          width: 2 + Math.min(3, thunderLv),
          life: 0.22,
          maxLife: 0.22,
        });
      }
    }

    // ❄️ 氷（水×風）：凍結＋氷柱シャード飛散
    const iceLv = this.getLevel("ice");
    if (iceLv > 0) {
      const freezeDur = target.isBoss ? 0.45 + iceLv * 0.15 : 1.2 + iceLv * 0.45;
      target.freezeTimer = Math.max(target.freezeTimer || 0, freezeDur);

      if (this.internalCooldowns.iceShatter <= 0) {
        this.internalCooldowns.iceShatter = 0.35;
        sound.playElement("ice");
        const shards = 3 + iceLv;
        const baseAng = Math.random() * Math.PI * 2;
        for (let s = 0; s < shards; s++) {
          const ang = baseAng + (Math.PI * 2 * s) / shards;
          this.projectiles.push({
            kind: "ice_shard",
            sourceId: "ice",
            x: target.x,
            y: target.y,
            vx: Math.cos(ang) * 290,
            vy: Math.sin(ang) * 290,
            angle: ang,
            radius: 10,
            dmg: Math.round(atk * (0.55 + iceLv * 0.2)),
            life: 0.42 + iceLv * 0.06,
            maxLife: 0.42 + iceLv * 0.06,
            color: "#7dd3fc",
            hitIds: new Set([target]),
            knockback: 45,
            applyFreeze: 0.7 + iceLv * 0.25,
          });
        }
        this.vfx.push({
          type: "ring",
          x: target.x,
          y: target.y,
          radius: 44 + iceLv * 8,
          color: "#7dd3fc",
          innerColor: "#ffffff",
          life: 0.22,
          maxLife: 0.22,
        });
      }
    }

    // 💨 蒸気（火×水）：高熱スチーム雲展開
    const steamLv = this.getLevel("steam");
    if (steamLv > 0 && this.internalCooldowns.steamCloud <= 0) {
      this.internalCooldowns.steamCloud = 0.85;
      if (this.clouds.length < 4 + steamLv) {
        this.clouds.push({
          x: target.x,
          y: target.y,
          radius: 58 + steamLv * 14,
          dps: Math.round(atk * (0.42 + steamLv * 0.16)),
          vulnBonus: 0.2 + steamLv * 0.08,
          tickTimer: 0,
          life: 3.0 + steamLv * 0.6,
          maxLife: 3.0 + steamLv * 0.6,
        });
      }
    }

    // ☄️ プラズマ（火×雷）：超高圧プラズマ雷柱
    const plasmaLv = this.getLevel("plasma");
    if (plasmaLv > 0 && this.internalCooldowns.plasmaStrike <= 0) {
      this.internalCooldowns.plasmaStrike = 0.55;
      sound.playElement("plasma");
      const radius = 66 + plasmaLv * 15;
      const dmg = Math.round(atk * (0.85 + plasmaLv * 0.32));
      this.vfx.push({
        type: "pillar",
        x: target.x,
        y: target.y,
        radius,
        color: "#f472b6",
        coreColor: "#fde047",
        life: 0.32,
        maxLife: 0.32,
      });
      for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - target.x, e.y - target.y);
        if (d <= radius + e.radius) {
          const ang = Math.atan2(e.y - target.y, e.x - target.x);
          enemyMgr.damageEnemy(e, dmg, true, Math.cos(ang) * 185, Math.sin(ang) * 185, null, "plasma");
        }
      }
    }

    // ⛈️ 嵐雷（水×雷）：周囲複数体へ同時雷撃ストーム
    const tempestLv = this.getLevel("tempest");
    if (tempestLv > 0 && this.internalCooldowns.tempestStrike <= 0) {
      this.internalCooldowns.tempestStrike = 1.45;
      sound.playElement("thunder");
      const maxTargets = 1 + tempestLv;
      const dmg = Math.round(atk * (0.48 + tempestLv * 0.16));
      const nearby = enemies
        .filter((e) => !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 210)
        .sort(() => Math.random() - 0.5)
        .slice(0, maxTargets);

      for (const e of nearby) {
        e.slowTimer = Math.max(e.slowTimer || 0, 1.4);
        e.slowPower = Math.max(e.slowPower || 0, 0.25);
        enemyMgr.damageEnemy(e, dmg, false, 0, 0, "#93c5fd", "tempest");
        this.vfx.push({
          type: "sky_bolt",
          x: e.x,
          y: e.y,
          color: "#60a5fa",
          coreColor: "#ffffff",
          life: 0.26,
          maxLife: 0.26,
        });
      }
    }

    // 🌌 星（アストラル）：銀河の流星雨（メテオスター）
    const astralLv = this.getLevel("astral");
    if (astralLv > 0 && this.internalCooldowns.astralMeteor <= 0) {
      this.internalCooldowns.astralMeteor = 0.72;
      sound.playElement("plasma");
      const meteors = 2 + astralLv;
      const radius = 64 + astralLv * 14;
      const dmg = Math.round(atk * (1.15 + astralLv * 0.42));
      const candidates = enemies.filter((e) => !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 340);

      for (let m = 0; m < meteors; m++) {
        const pick = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : target;
        const tx = pick.x + (Math.random() - 0.5) * 44;
        const ty = pick.y + (Math.random() - 0.5) * 44;
        this.vfx.push({
          type: "meteor",
          x: tx,
          y: ty,
          radius,
          life: 0.36,
          maxLife: 0.36,
        });
        for (const e of enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - tx, e.y - ty) <= radius + e.radius) {
            const ang = Math.atan2(e.y - ty, e.x - tx);
            enemyMgr.damageEnemy(e, dmg, true, Math.cos(ang) * 140, Math.sin(ang) * 140, "#c4b5fd", "astral");
          }
        }
      }
    }

    // 🕳️ 混沌（カオス）：虚無ブラックホール生成＆全状態異常付与
    const chaosLv = this.getLevel("chaos");
    if (chaosLv > 0 && this.internalCooldowns.chaosHole <= 0) {
      this.internalCooldowns.chaosHole = 1.25;
      if (this.blackHoles.length < 2 + Math.floor(chaosLv / 2)) {
        sound.playElement("plasma");
        this.blackHoles.push({
          x: target.x,
          y: target.y,
          radius: 72 + chaosLv * 14,
          tickDmg: Math.round(atk * (0.55 + chaosLv * 0.2)),
          burstDmg: Math.round(atk * (1.45 + chaosLv * 0.5)),
          tickTimer: 0,
          spin: 0,
          life: 2.6 + chaosLv * 0.45,
          maxLife: 2.6 + chaosLv * 0.45,
          level: chaosLv,
        });
      }
    }
  }

  // ==================== 毎フレーム更新 ====================
  update(dt, enemies, enemyMgr, player = null) {
    for (const k of Object.keys(this.internalCooldowns)) {
      if (this.internalCooldowns[k] > 0) {
        this.internalCooldowns[k] = Math.max(0, this.internalCooldowns[k] - dt);
      }
    }

    // 0. 🌌 星（アストラル）：周囲を周回する星屑衛星オービット
    const astralLv = this.getLevel("astral");
    if (astralLv > 0 && player) {
      this.orbitAngle += dt * (2.6 + astralLv * 0.35);
      this.orbitTickTimer -= dt;
      if (this.orbitTickTimer <= 0) {
        this.orbitTickTimer = 0.14;
        const count = 2 + astralLv;
        const orbitR = 76 + astralLv * 8;
        const hitDmg = Math.round(player.stats.atk * (0.72 + astralLv * 0.26));
        for (let k = 0; k < count; k++) {
          const ang = this.orbitAngle + (Math.PI * 2 * k) / count;
          const sx = player.x + Math.cos(ang) * orbitR;
          const sy = player.y + Math.sin(ang) * orbitR;
          for (const e of enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - sx, e.y - sy) <= 22 + e.radius) {
              enemyMgr.damageEnemy(e, hitDmg, false, Math.cos(ang) * 95, Math.sin(ang) * 95, "#fde047", "astral");
            }
          }
        }
      }
    }

    // 0.5 ✨ 創世（ジェネシス）：周期的な創世の聖域波動（敵弾消去＋HP回復＋周囲大ダメージ）
    const genesisLv = this.getLevel("genesis");
    if (genesisLv > 0 && player) {
      this.genesisWaveTimer -= dt;
      if (this.genesisWaveTimer <= 0) {
        this.genesisWaveTimer = Math.max(1.8, 3.2 - genesisLv * 0.3);
        const radius = 145 + genesisLv * 28;
        const dmg = Math.round(player.stats.atk * (1.35 + genesisLv * 0.45));
        sound.playHeal();

        // 周囲の敵弾を浄化消去！
        enemyMgr.enemyProjectiles = enemyMgr.enemyProjectiles.filter(
          (ep) => Math.hypot(ep.x - player.x, ep.y - player.y) > radius
        );

        // HP回復
        const heal = Math.round(player.stats.maxHp * (0.08 + genesisLv * 0.03));
        player.hp = Math.min(player.stats.maxHp, player.hp + heal);
        enemyMgr.addFloatingText(player.x, player.y - 30, `✨+${heal} HP`, "#fef08a");

        this.vfx.push({
          type: "genesis_wave",
          x: player.x,
          y: player.y,
          radius,
          life: 0.48,
          maxLife: 0.48,
        });

        for (const e of enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (d <= radius + e.radius) {
            const ang = Math.atan2(e.y - player.y, e.x - player.x);
            e.vulnTimer = Math.max(e.vulnTimer || 0, 3.0);
            e.vulnMult = Math.max(e.vulnMult || 1, 1.35 + genesisLv * 0.08);
            enemyMgr.damageEnemy(e, dmg, true, Math.cos(ang) * 160, Math.sin(ang) * 160, "#fef08a", "genesis");
          }
        }
      }
    }

    // 1. 属性プロジェクタイル（かまいたち・氷柱・雷刃・追尾エーテル弾）
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.homing) {
        let nearest = null;
        let bestD = 320;
        for (const e of enemies) {
          if (e.dead || p.hitIds.has(e)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) {
            bestD = d;
            nearest = e;
          }
        }
        if (nearest) {
          const desired = Math.atan2(nearest.y - p.y, nearest.x - p.x);
          const spd = Math.hypot(p.vx, p.vy);
          p.vx += (Math.cos(desired) * spd - p.vx) * Math.min(1, dt * 8);
          p.vy += (Math.sin(desired) * spd - p.vy) * Math.min(1, dt * 8);
          p.angle = Math.atan2(p.vy, p.vx);
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      for (const e of enemies) {
        if (e.dead || p.hitIds.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius) {
          p.hitIds.add(e);
          const ang = Math.atan2(p.vy, p.vx);
          enemyMgr.damageEnemy(
            e,
            p.dmg,
            Boolean(p.homing),
            Math.cos(ang) * p.knockback,
            Math.sin(ang) * p.knockback,
            p.homing ? "#fef08a" : null,
            p.sourceId || "weapon"
          );
          if (p.applyFreeze && !e.isBoss) {
            e.freezeTimer = Math.max(e.freezeTimer || 0, p.applyFreeze);
          }
        }
      }

      if (p.life <= 0) this.projectiles.splice(i, 1);
    }

    // 1.5 🕳️ 混沌（カオス）：虚無ブラックホール（強烈吸引＋全状態異常＋崩壊大爆発）
    for (let i = this.blackHoles.length - 1; i >= 0; i--) {
      const bh = this.blackHoles[i];
      bh.life -= dt;
      bh.spin += dt * 7;
      bh.tickTimer -= dt;

      // 範囲内の敵を中心へ強烈に引き寄せる
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = bh.x - e.x;
        const dy = bh.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 6 && d <= bh.radius * 1.35) {
          const pull = (e.isBoss ? 55 : 195) * dt;
          e.x += (dx / d) * pull;
          e.y += (dy / d) * pull;
        }
      }

      if (bh.tickTimer <= 0) {
        bh.tickTimer = 0.28;
        for (const e of enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - bh.x, e.y - bh.y) <= bh.radius + e.radius) {
            // 全状態異常を暴走付与
            e.burnTimer = Math.max(e.burnTimer || 0, 2.2);
            e.burnDps = Math.max(e.burnDps || 0, bh.tickDmg);
            e.burnSource = "chaos";
            e.slowTimer = Math.max(e.slowTimer || 0, 2.0);
            e.slowPower = Math.max(e.slowPower || 0, 0.45);
            e.vulnTimer = Math.max(e.vulnTimer || 0, 2.4);
            e.vulnMult = Math.max(e.vulnMult || 1, 1.35);
            if (!e.isBoss && Math.random() < 0.28) {
              e.freezeTimer = Math.max(e.freezeTimer || 0, 0.8);
            }
            enemyMgr.damageEnemy(e, bh.tickDmg, false, 0, 0, "#e879f9", "chaos");
          }
        }
      }

      if (bh.life <= 0) {
        // 終了時の重力崩壊大爆発！
        sound.playMagicBoom();
        this.vfx.push({
          type: "ring",
          x: bh.x,
          y: bh.y,
          radius: bh.radius * 1.25,
          color: "#7e22ce",
          innerColor: "#e879f9",
          life: 0.34,
          maxLife: 0.34,
        });
        for (const e of enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - bh.x, e.y - bh.y) <= bh.radius * 1.25 + e.radius) {
            const ang = Math.atan2(e.y - bh.y, e.x - bh.x);
            enemyMgr.damageEnemy(e, bh.burstDmg, true, Math.cos(ang) * 210, Math.sin(ang) * 210, "#e879f9", "chaos");
          }
        }
        this.blackHoles.splice(i, 1);
      }
    }

    // 2. 爆炎竜巻
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const t = this.tornadoes[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.life -= dt;
      t.spin += dt * 14;
      t.tickTimer -= dt;

      if (t.tickTimer <= 0) {
        t.tickTimer = 0.22;
        for (const e of enemies) {
          if (e.dead) continue;
          const dx = t.x - e.x;
          const dy = t.y - e.y;
          const d = Math.hypot(dx, dy);
          if (d <= t.radius + e.radius) {
            // 竜巻中心へ軽く吸い込みながら炎上＆ダメージ
            enemyMgr.damageEnemy(e, t.dmg, false, (dx / (d || 1)) * 55, (dy / (d || 1)) * 55, null, "blazestorm");
            e.burnTimer = Math.max(e.burnTimer || 0, 2.0);
            e.burnDps = Math.max(e.burnDps || 0, Math.round(t.dmg * 0.7));
            e.burnSource = "blazestorm";
          }
        }
      }

      if (t.life <= 0) this.tornadoes.splice(i, 1);
    }

    // 3. 蒸気雲
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.life -= dt;
      c.tickTimer -= dt;
      if (c.tickTimer <= 0) {
        c.tickTimer = 0.35;
        const tickDmg = Math.max(2, Math.round(c.dps * 0.35));
        for (const e of enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - c.x, e.y - c.y) <= c.radius + e.radius) {
            e.vulnTimer = Math.max(e.vulnTimer || 0, 1.5);
            e.vulnMult = Math.max(e.vulnMult || 1, 1 + c.vulnBonus);
            enemyMgr.damageEnemy(e, tickDmg, false, 0, 0, null, "steam");
          }
        }
      }
      if (c.life <= 0) this.clouds.splice(i, 1);
    }

    // 4. 一瞬VFX
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      this.vfx[i].life -= dt;
      if (this.vfx[i].life <= 0) this.vfx.splice(i, 1);
    }
  }

  // ==================== 描画 ====================
  drawGroundEffects(ctx) {
    ctx.save();
    // 蒸気雲（地面レイヤー）
    for (const c of this.clouds) {
      const alpha = Math.min(1, c.life / 0.6) * 0.42;
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(c.x, c.y, c.radius * 0.15, c.x, c.y, c.radius);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      grad.addColorStop(0.65, "rgba(186, 230, 253, 0.65)");
      grad.addColorStop(1, "rgba(226, 232, 240, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 🕳️ 混沌（カオス）：虚無ブラックホール（地面レイヤー）
    for (const bh of this.blackHoles) {
      const alpha = Math.min(1, bh.life / 0.35);
      ctx.save();
      ctx.translate(bh.x, bh.y);
      ctx.globalAlpha = alpha * 0.88;
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, bh.radius);
      grad.addColorStop(0, "rgba(12, 4, 24, 0.98)");
      grad.addColorStop(0.45, "rgba(88, 28, 135, 0.72)");
      grad.addColorStop(0.82, "rgba(232, 121, 249, 0.35)");
      grad.addColorStop(1, "rgba(232, 121, 249, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, bh.radius, 0, Math.PI * 2);
      ctx.fill();

      // 渦巻きアーク
      for (let arm = 0; arm < 3; arm++) {
        ctx.strokeStyle = arm === 0 ? "#e879f9" : "#a855f7";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * (0.35 + arm * 0.22), bh.spin + arm * 2.1, bh.spin + arm * 2.1 + 1.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  drawTopEffects(ctx, player = null) {
    ctx.save();

    // 0. 🌌 星（アストラル）：星屑衛星オービット
    const astralLv = this.getLevel("astral");
    if (astralLv > 0 && player) {
      const count = 2 + astralLv;
      const orbitR = 76 + astralLv * 8;
      ctx.save();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, orbitR, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < count; k++) {
        const ang = this.orbitAngle + (Math.PI * 2 * k) / count;
        const sx = player.x + Math.cos(ang) * orbitR;
        const sy = player.y + Math.sin(ang) * orbitR;
        ctx.fillStyle = "rgba(167, 139, 250, 0.45)";
        ctx.beginPath();
        ctx.arc(sx, sy, 13, 0, Math.PI * 2);
        ctx.fill();
        // 星型ダイヤ
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 9);
        ctx.lineTo(sx + 6, sy);
        ctx.lineTo(sx, sy + 9);
        ctx.lineTo(sx - 6, sy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }
      ctx.restore();
    }

    // 1. 爆炎竜巻
    for (const t of this.tornadoes) {
      const alpha = Math.min(1, t.life / 0.45);
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.globalAlpha = alpha * 0.85;
      for (let ring = 0; ring < 3; ring++) {
        const r = t.radius * (0.45 + ring * 0.28);
        ctx.strokeStyle = ring === 0 ? "#fde047" : ring === 1 ? "#fb923c" : "#ef4444";
        ctx.lineWidth = 4 - ring;
        ctx.beginPath();
        ctx.arc(0, 0, r, t.spin + ring * 2.1, t.spin + ring * 2.1 + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 属性プロジェクタイル（かまいたち・氷柱・雷刃）
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.6);

      if (p.kind === "wind" || p.kind === "galebolt") {
        // 三日月のかまいたち / 雷刃
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.kind === "galebolt" ? 5 : 4;
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-4, 0, p.radius - 2, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      } else if (p.kind === "ice_shard") {
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (p.kind === "aether") {
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(0, -7);
        ctx.lineTo(-10, 0);
        ctx.lineTo(0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. VFX（爆発リング、水波紋、チェインライトニング、プラズマ柱、嵐雷）
    for (const v of this.vfx) {
      const t = v.life / v.maxLife;
      const prog = 1 - t;
      ctx.save();

      if (v.type === "ring") {
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius * (0.4 + prog * 0.65), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = v.innerColor || "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (v.type === "water_wave") {
        ctx.globalAlpha = t * 0.9;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 4 * t + 1;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius * (0.25 + prog * 0.85), 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === "lightning") {
        ctx.globalAlpha = t;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = v.width + 2;
        ctx.beginPath();
        for (let i = 0; i < v.points.length; i++) {
          const pt = v.points[i];
          if (i === 0) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            const prev = v.points[i - 1];
            const mx = (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 18;
            const my = (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 18;
            ctx.lineTo(mx, my);
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (v.type === "pillar") {
        ctx.globalAlpha = t * 0.92;
        const w = v.radius * 0.65 * t;
        ctx.fillStyle = v.color;
        ctx.fillRect(v.x - w, v.y - 260, w * 2, 265);
        ctx.fillStyle = v.coreColor;
        ctx.fillRect(v.x - w * 0.45, v.y - 260, w * 0.9, 265);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius * (0.35 + prog * 0.7), 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === "sky_bolt") {
        ctx.globalAlpha = t;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 6 * t + 2;
        ctx.beginPath();
        ctx.moveTo(v.x + (Math.random() - 0.5) * 20, v.y - 220);
        ctx.lineTo(v.x - 10, v.y - 120);
        ctx.lineTo(v.x + 12, v.y - 55);
        ctx.lineTo(v.x, v.y);
        ctx.stroke();
        ctx.strokeStyle = v.coreColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (v.type === "meteor") {
        // 🌌 銀河の流星落下＋星雲爆発
        ctx.globalAlpha = t;
        const fallX = v.x + t * 130;
        const fallY = v.y - t * 210;
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 10 * t + 2;
        ctx.beginPath();
        ctx.moveTo(fallX, fallY);
        ctx.lineTo(v.x, v.y);
        ctx.stroke();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4 * t + 1;
        ctx.stroke();
        // 着弾星雲リング
        const r = v.radius * (0.35 + prog * 0.72);
        const grad = ctx.createRadialGradient(v.x, v.y, r * 0.1, v.x, v.y, r);
        grad.addColorStop(0, "rgba(253, 224, 71, 0.85)");
        grad.addColorStop(0.55, "rgba(167, 139, 250, 0.55)");
        grad.addColorStop(1, "rgba(167, 139, 250, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.type === "genesis_wave") {
        // ✨ 創世の聖域波動
        ctx.globalAlpha = t * 0.9;
        const r = v.radius * (0.2 + prog * 0.88);
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 8 * t + 2;
        ctx.beginPath();
        ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath();
        ctx.arc(v.x, v.y, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    ctx.restore();
  }
}
