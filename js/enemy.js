// 敵AI・ウェーブ湧き・エリート・ボス挙動（敵弾幕含む）・ドロップ（ジェム／宝箱／回復／マグネット）

import { getEnemySprite, getChestSprite, getPickupSprite, getPropSprite, isEnemyPngReady } from "./sprites.js?v=0.3.0";
import { rollLootItem } from "./items.js?v=0.3.0";
import { sound, getBattleBgmTrack } from "./audio.js?v=0.3.0";
import { ALL_ELEMENTS } from "./elements.js?v=0.3.0";

const ENEMY_BASE = {
  slime: { hp: 28, atk: 8, speed: 58, exp: 7, gold: 4, radius: 14, scale: 3, kbResist: 1.0 },
  bat: { hp: 22, atk: 10, speed: 96, exp: 9, gold: 5, radius: 13, scale: 3, kbResist: 1.0 },
  king_slime: { hp: 850, atk: 16, speed: 78, exp: 120, gold: 120, radius: 36, scale: 6, kbResist: 0.12 },

  // Stage 2: 黄昏の森
  goblin: { hp: 34, atk: 11, speed: 82, exp: 10, gold: 6, radius: 14, scale: 3, kbResist: 0.9 },
  wolf: { hp: 26, atk: 13, speed: 122, exp: 12, gold: 7, radius: 14, scale: 3, kbResist: 0.85 },
  treant: { hp: 1650, atk: 23, speed: 66, exp: 200, gold: 240, radius: 38, scale: 6, kbResist: 0.08 },

  // Stage 3: クリスタル洞窟
  skeleton: { hp: 38, atk: 13, speed: 68, exp: 14, gold: 9, radius: 14, scale: 3, kbResist: 0.9 },
  golem: { hp: 92, atk: 18, speed: 46, exp: 20, gold: 13, radius: 19, scale: 4, kbResist: 0.3 },
  crystal_dragon: { hp: 2900, atk: 30, speed: 88, exp: 320, gold: 420, radius: 42, scale: 6, kbResist: 0.06 },

  // Stage 5: 常夏のサンゴビーチ
  coral_crab: { hp: 46, atk: 14, speed: 84, exp: 16, gold: 11, radius: 15, scale: 3, kbResist: 0.65 },
  jellyfish: { hp: 36, atk: 14, speed: 70, exp: 16, gold: 11, radius: 14, scale: 3, kbResist: 0.9 },
  kraken_queen: { hp: 4600, atk: 38, speed: 84, exp: 420, gold: 680, radius: 44, scale: 6, kbResist: 0.06 },

  // Stage 6: 紅蓮の溶岩神殿
  imp: { hp: 42, atk: 16, speed: 102, exp: 19, gold: 13, radius: 14, scale: 3, kbResist: 0.85 },
  lava_knight: { hp: 108, atk: 20, speed: 58, exp: 24, gold: 16, radius: 19, scale: 4, kbResist: 0.25 },
  inferno_phoenix: { hp: 6200, atk: 45, speed: 96, exp: 540, gold: 920, radius: 44, scale: 6, kbResist: 0.05 },

  // Stage 7: 夢幻のクロゼット回廊
  phantom_doll: { hp: 48, atk: 18, speed: 86, exp: 22, gold: 16, radius: 14, scale: 3, kbResist: 0.85 },
  mirror_knight: { hp: 118, atk: 22, speed: 72, exp: 28, gold: 19, radius: 19, scale: 4, kbResist: 0.25 },
  grand_mirror_queen: { hp: 8200, atk: 52, speed: 98, exp: 700, gold: 1300, radius: 44, scale: 6, kbResist: 0.04 },
};

export class EnemyManager {
  constructor(stage, opts = {}) {
    this.stage = stage;
    this.goldMult = 0.25 * (1 + (Number(opts.goldBonus) || 0)) * (stage.hardGoldMult || 1);
    this.bossDmgMult = 1;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.gems = [];
    this.elementOrbs = []; // 属性ポイント用ドロップ
    this.chests = [];
    this.pickups = []; // { type: "heal" | "magnet", x, y, bob }
    this.damageTexts = [];

    this.spawnTimer = 0.5;
    this.eliteTriggered = new Set();
    this.nextEndlessEliteTime = 45;
    this.nextEndlessBossTime = stage.bossTime || 90;
    this.endlessBossWave = 0;
    this.bossSchedule =
      Array.isArray(stage.bosses) && stage.bosses.length > 0
        ? stage.bosses
        : stage.boss
          ? [{ ...stage.boss, time: stage.bossTime || 120 }]
          : [];
    this.bossWaveIndex = 0;
    this.bossWavesDefeated = 0;
    this.nextScheduledBossTime = this.bossSchedule[0]?.time ?? (stage.bossTime || 120);
    this.lastElapsedTime = 0;
    this.pendingBossToast = null;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.bossRef = null;
    this.bossKills = 0;
    this.enragedBossKills = 0;
    this.nextGoldenSlimeTime = 50 + Math.random() * 20;
    this.goldenSlimeSpawns = 0;

    this.kills = 0;
    this.goldEarned = 0;
    this.threadsEarned = 0;
    this.lootEarned = [];
    this.pendingBossLoot = [];

    // バトル詳細レポート用ダメージ集計
    this.damageBySource = {};
    this.totalDamage = 0;
    this.maxHitDamage = 0;
    this.hitCount = 0;
    this.critCount = 0;

    // フィールドオブジェクト＆バフ魔法陣
    this.fieldProps = [];
    this.propDebris = [];
    this.magicCircles = [];
    this.propSpawnTimer = 5.5;
    this.circleSpawnTimer = 12.0;
  }

  spawnEnemy(kind, variant, player, { isElite = false, isBoss = false, timeFactor = 1, customPos = null } = {}) {
    const base = ENEMY_BASE[kind] || ENEMY_BASE.slime;
    const angle = Math.random() * Math.PI * 2;
    const dist = isBoss ? 320 : 360 + Math.random() * 140;

    const power = this.stage.stagePower * timeFactor;
    let hp = Math.round(base.hp * power * (this.stage.hardHpMult || 1) * 1.35);
    let atk = Math.round(base.atk * Math.sqrt(power) * (this.stage.hardAtkMult || 1) * 2.1);
    let speed = base.speed * (this.stage.hardSpeedMult || 1);
    let radius = base.radius;
    let scale = base.scale;
    let exp = base.exp;
    let gold = base.gold;
    let kbResist = base.kbResist ?? 1.0;
    let name = null;

    if (isElite) {
      hp = Math.round(hp * 5.0);
      atk = Math.round(atk * 1.38);
      speed *= 1.08;
      radius = Math.round(radius * 1.4);
      scale = Math.min(5, scale + 1);
      exp *= 5;
      gold *= 4;
      kbResist *= 0.4;
    }

    let bossWaveLabel = null;
    let isFinalBoss = true;
    if (isBoss) {
      const b = customPos?.bossDef || this.stage.boss;
      const bossMult = customPos?.bossMult || 1;
      hp = Math.round(b.hp * bossMult * 4.2);
      atk = Math.round(b.atk * Math.sqrt(bossMult) * 2.5);
      speed = Math.round(b.speed * 1.1);
      gold = Math.round(b.goldReward * bossMult);
      name = b.name;
      bossWaveLabel = customPos?.bossWaveLabel || null;
      isFinalBoss = customPos?.isFinalBoss !== undefined ? Boolean(customPos.isFinalBoss) : true;
    }

    const x = customPos?.x !== undefined ? customPos.x : player.x + Math.cos(angle) * dist;
    const y = customPos?.y !== undefined ? customPos.y : player.y + Math.sin(angle) * dist;

    const enemy = {
      kind,
      variant,
      name,
      bossWaveLabel,
      isFinalBoss,
      isElite,
      isBoss,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp,
      maxHp: hp,
      atk,
      speed,
      radius,
      scale,
      exp,
      gold,
      kbResist,
      hitFlash: 0,
      animTime: Math.random() * 5,
      dead: false,
      // 属性状態異常
      burnTimer: 0,
      burnDps: 0,
      burnTick: 0.45,
      slowTimer: 0,
      slowPower: 0,
      freezeTimer: 0,
      stunTimer: 0,
      vulnTimer: 0,
      vulnMult: 1,
      // 行動タイマー
      shootTimer: 1.6 + Math.random() * 1.4,
      bossDashTimer: 3.5,
      bossDashActive: 0,
      bossSkillTimer: 2.6,
      bossPhaseToggle: false,
      bossTelegraph: null,
      bossEnraged: false,
      dashVx: 0,
      dashVy: 0,
    };

    this.enemies.push(enemy);
    if (isBoss) this.bossRef = enemy;
    return enemy;
  }

  fireEnemyProjectile({ x, y, angle, speed, dmg, radius = 6, color = "#fde047", style = "orb", life = 3.2 }) {
    this.enemyProjectiles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      dmg,
      radius,
      color,
      style,
      life,
      rot: angle,
    });
  }

  clearEnemyProjectilesInRadius(x, y, radius, dirAngle = null, halfArc = Math.PI) {
    let cleared = 0;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      const dx = p.x - x;
      const dy = p.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + (p.radius || 0)) continue;
      if (dirAngle !== null && halfArc < Math.PI) {
        const ang = Math.atan2(dy, dx);
        let diff = ang - dirAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > halfArc) continue;
      }
      this.enemyProjectiles.splice(i, 1);
      cleared += 1;
    }
    return cleared;
  }

  isWeaknessSource(sourceId) {
    const weakList = this.stage?.weakElements;
    if (!Array.isArray(weakList) || weakList.length === 0) return false;
    if (!sourceId || sourceId === "weapon" || sourceId === "set_bonus" || sourceId === "counter_nova") {
      return false;
    }
    const def = ALL_ELEMENTS[sourceId];
    if (!def) return false;
    if (def.isUltimate) return true;
    if (weakList.includes(sourceId)) return true;
    if (Array.isArray(def.recipe) && def.recipe.some((r) => weakList.includes(r))) return true;
    return false;
  }

  spawnGoldenSlime(player) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 250 + Math.random() * 50;
    const hp = Math.round(75 * this.stage.stagePower * (this.stage.hardHpMult || 1));
    const speed = Math.round(112 * (this.stage.hardSpeedMult || 1));
    const gold = Math.round(160 * this.stage.stagePower);
    const enemy = {
      kind: "slime",
      variant: "pink",
      name: "✨ ゴールデンスライム",
      isGoldenRare: true,
      isElite: false,
      isBoss: false,
      x: player.x + Math.cos(angle) * dist,
      y: player.y + Math.sin(angle) * dist,
      vx: 0,
      vy: 0,
      facing: 1,
      hp,
      maxHp: hp,
      atk: 0,
      speed,
      radius: 17,
      scale: 3.6,
      exp: 35,
      gold,
      kbResist: 0.35,
      hitFlash: 0,
      animTime: Math.random() * 5,
      dead: false,
      fleeTimer: 16.0,
      maxFleeTimer: 16.0,
      burnTimer: 0,
      burnDps: 0,
      burnTick: 0.45,
      slowTimer: 0,
      slowPower: 0,
      freezeTimer: 0,
      stunTimer: 0,
      vulnTimer: 0,
      vulnMult: 1,
      shootTimer: 99,
      bossDashTimer: 99,
      bossDashActive: 0,
      bossSkillTimer: 99,
      bossPhaseToggle: false,
      bossTelegraph: null,
      bossEnraged: false,
      dashVx: 0,
      dashVy: 0,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  damageEnemy(enemy, dmg, isCrit, kbX, kbY, textColor = null, sourceId = "weapon") {
    if (enemy.dead) return;
    let finalDmg = enemy.vulnTimer > 0 ? Math.max(1, Math.round(dmg * (enemy.vulnMult || 1.2))) : dmg;
    const isWeak = this.isWeaknessSource(sourceId);
    if (isWeak) {
      finalDmg = Math.max(1, Math.round(finalDmg * 1.3));
    }
    if ((enemy.isBoss || enemy.isElite) && this.bossDmgMult > 1) {
      finalDmg = Math.max(1, Math.round(finalDmg * this.bossDmgMult));
    }
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.13;

    if (enemy.isBoss && enemy.hp > 0 && !enemy.bossEnraged && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.bossEnraged = true;
      enemy.speed = Math.round(enemy.speed * 1.2);
      enemy.bossSkillTimer = Math.min(enemy.bossSkillTimer, 0.5);
      this.pendingBossToast = `💢 ${enemy.name || "BOSS"} が怒り状態に突入！（攻撃強化）`;
      this.addFloatingText(enemy.x, enemy.y - enemy.radius - 14, "💢 怒りフェーズ！", "#fb7185");
      sound.playMagicBoom();
    }

    const src = sourceId || "weapon";
    this.damageBySource[src] = (this.damageBySource[src] || 0) + finalDmg;
    this.totalDamage += finalDmg;
    if (finalDmg > this.maxHitDamage) this.maxHitDamage = finalDmg;
    this.hitCount += 1;
    if (isCrit) this.critCount += 1;

    enemy.vx += kbX * enemy.kbResist;
    enemy.vy += kbY * enemy.kbResist;

    this.damageTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 16,
      y: enemy.y - enemy.radius,
      text: isWeak ? (isCrit ? `${finalDmg}★!` : `${finalDmg}★`) : isCrit ? `${finalDmg}!` : `${finalDmg}`,
      color: textColor || (isWeak || isCrit ? (isWeak ? "#fef08a" : "#fde047") : "#ffffff"),
      size: isWeak ? (isCrit ? 18 : 15) : isCrit ? 17 : 13,
      life: 0.65,
      maxLife: 0.65,
    });

    if (isCrit) sound.playHit(true);

    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.kills += 1;
      if (enemy.isGoldenRare) {
        const gain = Math.max(15, Math.round(enemy.gold * this.goldMult));
        this.goldEarned += gain;
        sound.playChest();
        this.addFloatingText(enemy.x, enemy.y - 26, `✨ RARE撃破! +${gain}G`, "#fde047");
        this.chests.push({
          x: enemy.x,
          y: enemy.y,
          guaranteedRare: true,
          bob: Math.random() * Math.PI * 2,
        });
        for (let i = 0; i < 2; i++) {
          this.elementOrbs.push({
            x: enemy.x + (Math.random() - 0.5) * 24,
            y: enemy.y + (Math.random() - 0.5) * 24,
            points: 3,
            big: true,
            bob: Math.random() * 6,
            magnetized: false,
          });
        }
        this.gems.push({
          x: enemy.x,
          y: enemy.y,
          exp: enemy.exp,
          tier: "red",
          magnetized: false,
        });
        return;
      }
      if (enemy.isBoss || enemy.isElite || Math.random() < 0.4) {
        this.goldEarned += Math.max(1, Math.round(enemy.gold * this.goldMult));
      }

      // 経験値ジェム
      this.gems.push({
        x: enemy.x,
        y: enemy.y,
        exp: enemy.exp,
        tier: enemy.exp >= 30 ? "red" : enemy.exp >= 12 ? "green" : "blue",
        magnetized: false,
      });

      // 属性オーブ（経験値とは別のドロップアイテム）
      if (enemy.isElite || enemy.isBoss) {
        const count = enemy.isBoss ? 3 : 2;
        for (let i = 0; i < count; i++) {
          this.elementOrbs.push({
            x: enemy.x + (Math.random() - 0.5) * 28,
            y: enemy.y + (Math.random() - 0.5) * 28,
            points: 3,
            big: true,
            bob: Math.random() * 6,
            magnetized: false,
          });
        }
      } else if (Math.random() < 0.44) {
        this.elementOrbs.push({
          x: enemy.x + (Math.random() - 0.5) * 14,
          y: enemy.y + (Math.random() - 0.5) * 14,
          points: 1,
          big: false,
          bob: Math.random() * 6,
          magnetized: false,
        });
      }

      // 宝箱ドロップ（エリート確定、通常2.2%／ボスはドロップせず直接入手）
      if (enemy.isBoss) {
        const dropCount = this.stage.isEndless || enemy.isFinalBoss !== false ? 2 : 1;
        sound.playChest();
        for (let i = 0; i < dropCount; i++) {
          const weights = { ...this.stage.rarityWeights };
          weights.common = 0;
          weights.uncommon = Math.round(weights.uncommon * 0.5);
          weights.rare *= 2;
          weights.epic *= 2;
          weights.legendary *= 2;
          const item = rollLootItem(weights, this.stage.stagePower, this.stage);
          this.lootEarned.push(item);
          this.pendingBossLoot.push(item);
        }
      } else if (enemy.isElite || Math.random() < 0.022) {
        this.chests.push({
          x: enemy.x,
          y: enemy.y,
          guaranteedRare: enemy.isElite,
          bob: Math.random() * Math.PI * 2,
        });
      }

      // 回復ハート・マグネットドロップ
      if (enemy.isElite) {
        if (Math.random() < 0.45) {
          this.pickups.push({ type: "heal", x: enemy.x - 18, y: enemy.y + 10, bob: 0 });
        }
      } else if (!enemy.isBoss) {
        const roll = Math.random();
        if (roll < 0.008) {
          this.pickups.push({ type: "heal", x: enemy.x, y: enemy.y, bob: Math.random() * 6 });
        } else if (roll < 0.018) {
          this.pickups.push({ type: "magnet", x: enemy.x, y: enemy.y, bob: Math.random() * 6 });
        }
      }

      if (enemy.isBoss) {
        this.bossKills += 1;
        if (enemy.bossEnraged) this.enragedBossKills += 1;
        this.enemyProjectiles = [];
        const isHighStage = (this.stage.stagePower || 1) >= 2.3;
        let threadGain = 0;
        if (this.stage.isEndless) {
          threadGain = 3;
        } else if (this.stage.isHard) {
          threadGain = enemy.isFinalBoss !== false ? (isHighStage ? 4 : 3) : 2;
        }
        if (threadGain > 0) {
          this.threadsEarned += threadGain;
          this.addFloatingText(enemy.x, enemy.y - 46, `🧵 +${threadGain} 幻影の糸`, "#e9d5ff");
        }

        if (this.stage.isEndless) {
          // エンドレス：ボス撃破で回復ハートも追加ドロップして継続！
          this.pickups.push({ type: "heal", x: enemy.x - 24, y: enemy.y, bob: 0 });
          this.bossRef = null;
          sound.playBgm(getBattleBgmTrack(this.stage));
        } else {
          this.bossWavesDefeated += 1;
          const total = this.bossSchedule.length;
          if (this.bossWavesDefeated < total) {
            this.pickups.push({ type: "heal", x: enemy.x - 24, y: enemy.y, bob: 0 });
            this.bossRef = null;
            sound.playBgm(getBattleBgmTrack(this.stage));
            const nextDef = this.bossSchedule[this.bossWaveIndex];
            if (nextDef) {
              this.nextScheduledBossTime = Math.max(nextDef.time, this.lastElapsedTime + 25);
            }
            this.pendingBossToast =
              threadGain > 0
                ? `✨ BOSS撃破（${this.bossWavesDefeated}/${total}）！ 🧵幻影の糸 +${threadGain}`
                : `✨ BOSS撃破（${this.bossWavesDefeated}/${total}）！`;
          } else {
            this.bossDefeated = true;
          }
        }
      }
    }
  }

  getBattleReport(elapsedTime, weaponName = null) {
    const safeSec = Math.max(1, Number(elapsedTime) || 1);
    const breakdown = Object.entries(this.damageBySource)
      .filter(([, dmg]) => dmg > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id, damage]) => ({
        id,
        damage,
        pct: this.totalDamage > 0 ? Math.round((damage / this.totalDamage) * 1000) / 10 : 0,
        dps: Math.round(damage / safeSec),
      }));
    return {
      totalDamage: this.totalDamage,
      dps: Math.round(this.totalDamage / safeSec),
      maxHitDamage: this.maxHitDamage,
      critRate: this.hitCount > 0 ? Math.round((this.critCount / this.hitCount) * 100) : 0,
      hitCount: this.hitCount,
      weaponName,
      breakdown,
    };
  }

  // フィールドオブジェクト（木箱・鉱石等）破壊判定
  damageFieldPropsInRadius(x, y, radius, dirAngle = null, halfArc = Math.PI) {
    let broken = 0;
    for (let i = this.fieldProps.length - 1; i >= 0; i--) {
      const prop = this.fieldProps[i];
      const dx = prop.x - x;
      const dy = prop.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + prop.radius) continue;
      if (dirAngle !== null && halfArc < Math.PI && dist > prop.radius + 14) {
        const ang = Math.atan2(dy, dx);
        let diff = ang - dirAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > halfArc) continue;
      }
      this.breakFieldProp(prop);
      this.fieldProps.splice(i, 1);
      broken += 1;
    }
    return broken;
  }

  breakFieldProp(prop) {
    sound.playHit(false);
    // 破壊パーティクル（テーマ色の破片6個＋拡散リング）
    const colorsByTheme = {
      meadow: ["#f2b66d", "#c97b38", "#ffe38a", "#52d669"],
      forest: ["#e07a44", "#9c4022", "#8be050", "#f5c147"],
      cave: ["#7dd3fc", "#38bdf8", "#c084fc", "#e0f2fe"],
      astral: ["#fde047", "#c084fc", "#ffffff", "#f59e0b"],
      beach: ["#38bdf8", "#fb7185", "#fde047", "#fef3c7"],
      volcano: ["#f97316", "#fde047", "#dc2626", "#52525b"],
      closet: ["#f472b6", "#fde047", "#c084fc", "#fce7f3"],
    };
    const palette = colorsByTheme[prop.theme] || colorsByTheme.meadow;
    this.propDebris.push({
      type: "ring",
      x: prop.x,
      y: prop.y,
      radius: 28,
      color: palette[0],
      life: 0.28,
      maxLife: 0.28,
    });
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
      const spd = 75 + Math.random() * 85;
      this.propDebris.push({
        type: "chip",
        x: prop.x,
        y: prop.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 4 + Math.random() * 3,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        color: palette[i % palette.length],
        life: 0.42 + Math.random() * 0.16,
        maxLife: 0.58,
      });
    }

    const roll = Math.random();
    if (roll < 0.12) {
      this.pickups.push({ type: "heal", x: prop.x, y: prop.y, bob: 0 });
      this.addFloatingText(prop.x, prop.y - 16, "💖 回復ドロップ", "#ff8fb3");
    } else if (roll < 0.4) {
      this.pickups.push({ type: "magnet", x: prop.x, y: prop.y, bob: 0 });
      this.addFloatingText(prop.x, prop.y - 16, "🧲 マグネット", "#72efdd");
    } else if (roll < 0.8) {
      const bonusGold = Math.max(4, Math.round((10 + Math.random() * 10) * this.stage.stagePower * this.goldMult));
      this.goldEarned += bonusGold;
      sound.playGem();
      this.addFloatingText(prop.x, prop.y - 16, `🪙 +${bonusGold} G`, "#fde047");
    } else {
      this.elementOrbs.push({ x: prop.x, y: prop.y, points: 3, big: true, bob: 0, magnetized: false });
      this.addFloatingText(prop.x, prop.y - 16, "🔮 大属性オーブ", "#c084fc");
    }
  }

  updateFieldGimmicks(dt, player, onToast) {
    // 1. 破壊可能オブジェクトのスポーン・維持（最大6個）
    this.propSpawnTimer -= dt;
    if (this.propSpawnTimer <= 0) {
      this.propSpawnTimer = 9 + Math.random() * 4;
      if (this.fieldProps.length < 6) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 240 + Math.random() * 210;
        this.fieldProps.push({
          x: player.x + Math.cos(ang) * dist,
          y: player.y + Math.sin(ang) * dist,
          radius: 16,
          theme: this.stage.theme || "meadow",
          bob: Math.random() * Math.PI * 2,
        });
      }
    }
    for (let i = this.fieldProps.length - 1; i >= 0; i--) {
      const p = this.fieldProps[i];
      p.bob += dt * 3;
      const dist = Math.hypot(player.x - p.x, player.y - p.y);
      if (dist > 950) {
        this.fieldProps.splice(i, 1);
        continue;
      }
      // 回避ダッシュ体当たりやプロジェクタイル接触でも破壊可能
      if (player.dashTimer > 0 && dist <= player.radius + p.radius + 10) {
        this.breakFieldProp(p);
        this.fieldProps.splice(i, 1);
        continue;
      }
      let hitByProj = false;
      for (const proj of player.projectiles || []) {
        if (Math.hypot(proj.x - p.x, proj.y - p.y) <= (proj.radius || 8) + p.radius) {
          hitByProj = true;
          break;
        }
      }
      if (hitByProj) {
        this.breakFieldProp(p);
        this.fieldProps.splice(i, 1);
      }
    }

    // 2. バフ魔法陣のスポーン・踏破発動（最大2個）
    this.circleSpawnTimer -= dt;
    if (this.circleSpawnTimer <= 0) {
      this.circleSpawnTimer = 22 + Math.random() * 6;
      if (this.magicCircles.length < 2) {
        const defs = [
          { buffType: "atk", icon: "🔥", label: "ATK+35%", color: "#fb7185", toast: "🔥 攻撃力 +35%（12秒）発動！" },
          { buffType: "aspd", icon: "⚡", label: "速度+35%", color: "#fde047", toast: "⚡ 攻撃速度 +35%（12秒）発動！" },
          { buffType: "speed", icon: "💨", label: "移動+35%", color: "#38bdf8", toast: "💨 移動速度 +35%（12秒）発動！" },
        ];
        const chosen = defs[Math.floor(Math.random() * defs.length)];
        const ang = Math.random() * Math.PI * 2;
        const dist = 250 + Math.random() * 190;
        this.magicCircles.push({
          x: player.x + Math.cos(ang) * dist,
          y: player.y + Math.sin(ang) * dist,
          radius: 38,
          rot: 0,
          life: 45,
          ...chosen,
        });
      }
    }
    for (let i = this.magicCircles.length - 1; i >= 0; i--) {
      const c = this.magicCircles[i];
      c.rot += dt * 1.4;
      c.life -= dt;
      const dist = this.distToPlayerPickup(player, c.x, c.y);
      if (dist <= c.radius + player.radius * 0.45) {
        player.applyTempBuff(c.buffType, 12);
        sound.playHeal();
        this.addFloatingText(player.x, player.y - 32, `${c.icon} ${c.label}`, c.color);
        if (onToast) onToast(`✨ 魔法陣発動！ ${c.toast}`);
        this.magicCircles.splice(i, 1);
        continue;
      }
      if (c.life <= 0 || dist > 980) {
        this.magicCircles.splice(i, 1);
      }
    }

    // 3. 破壊パーティクル更新
    for (let i = this.propDebris.length - 1; i >= 0; i--) {
      const d = this.propDebris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.propDebris.splice(i, 1);
        continue;
      }
      if (d.type === "chip") {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 260 * dt;
        d.rot += d.vrot * dt;
      }
    }
  }

  // プレイヤーの見た目縦範囲（胴体〜足元: y-6 〜 y+26）に対する最短距離（アイテム・魔法陣取得用）
  distToPlayerPickup(player, x, y) {
    const clampedY = Math.max(player.y - 6, Math.min(player.y + 26, y));
    return Math.hypot(player.x - x, clampedY - y);
  }

  addFloatingText(x, y, text, color = "#72efdd") {
    this.damageTexts.push({
      x,
      y,
      text,
      color,
      size: 13,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  update(dt, elapsedTime, player, { onToast, onLevelUp, onChestOpened, onElementOrb }) {
    this.lastElapsedTime = elapsedTime;
    this.bossDmgMult = player?.stats?.bossDmgMult || 1;
    this.updateFieldGimmicks(dt, player, onToast);
    if (this.pendingBossToast) {
      const msg = this.pendingBossToast;
      this.pendingBossToast = null;
      if (onToast) onToast(msg);
    }
    // 1. エリート出現
    if (this.stage.isEndless) {
      if (elapsedTime >= this.nextEndlessEliteTime) {
        this.nextEndlessEliteTime += 45;
        const pick = this.stage.enemies[Math.floor(Math.random() * this.stage.enemies.length)];
        this.spawnEnemy(pick.kind, pick.variant, player, {
          isElite: true,
          timeFactor: 1 + elapsedTime / 75,
        });
        if (onToast) onToast("⚠️ エリート敵が出現！（撃破で宝箱＆回復ドロップ）");
      }
    } else {
      for (const et of this.stage.eliteTimes) {
        if (elapsedTime >= et && !this.eliteTriggered.has(et)) {
          this.eliteTriggered.add(et);
          const pick = this.stage.enemies[Math.floor(Math.random() * this.stage.enemies.length)];
          const eliteScale = 1 + Math.min(1.4, (elapsedTime / Math.max(120, this.stage.bossTime || 150)) * 1.2);
          this.spawnEnemy(pick.kind, pick.variant, player, {
            isElite: true,
            timeFactor: eliteScale,
          });
          if (onToast) onToast("⚠️ エリート敵が出現！（撃破で宝箱＆回復ドロップ）");
        }
      }
    }

    // 1.5 レア敵イベント（ゴールデンスライム）
    if (
      (this.stage.isEndless || this.goldenSlimeSpawns < 3) &&
      elapsedTime >= this.nextGoldenSlimeTime
    ) {
      this.spawnGoldenSlime(player);
      this.goldenSlimeSpawns += 1;
      this.nextGoldenSlimeTime = elapsedTime + 65 + Math.random() * 20;
      if (onToast) onToast("✨ レア敵「ゴールデンスライム」が出現！逃げる前に倒せ！");
    }

    // 2. ボス出現
    if (this.stage.isEndless) {
      if (elapsedTime >= this.nextEndlessBossTime && (!this.bossRef || this.bossRef.dead)) {
        const pool = this.stage.bossPool || [this.stage.boss];
        const b = pool[this.endlessBossWave % pool.length];
        const bossMult = 1 + this.endlessBossWave * 0.35;
        this.endlessBossWave += 1;
        this.nextEndlessBossTime = elapsedTime + (this.stage.bossTime || 90);
        this.spawnEnemy(b.kind, b.variant, player, {
          isBoss: true,
          customPos: { bossDef: b, bossMult, bossWaveLabel: `WAVE ${this.endlessBossWave}`, isFinalBoss: true },
        });
        sound.playBgm("boss");
        if (onToast) onToast(`👑 WAVE ${this.endlessBossWave} BOSS降臨: ${b.name}！`);
      }
    } else if (
      this.bossWaveIndex < this.bossSchedule.length &&
      elapsedTime >= this.nextScheduledBossTime &&
      (!this.bossRef || this.bossRef.dead)
    ) {
      const total = this.bossSchedule.length;
      const waveNo = this.bossWaveIndex + 1;
      const isFinal = waveNo === total;
      const b = this.bossSchedule[this.bossWaveIndex];
      const bossWaveLabel = isFinal ? `[FINAL ${waveNo}/${total}]` : `[${waveNo}/${total}]`;
      this.bossWaveIndex += 1;
      this.bossSpawned = isFinal;
      if (this.bossWaveIndex < total) {
        this.nextScheduledBossTime = this.bossSchedule[this.bossWaveIndex].time;
      }
      this.spawnEnemy(b.kind, b.variant, player, {
        isBoss: true,
        customPos: { bossDef: b, bossMult: 1, bossWaveLabel, isFinalBoss: isFinal },
      });
      sound.playBgm("boss");
      if (onToast) {
        onToast(
          isFinal
            ? `👑 FINAL BOSS [${waveNo}/${total}] 出現: ${b.name}！`
            : `👑 BOSS [${waveNo}/${total}] 出現: ${b.name}！`
        );
      }
    }

    // 3. 通常ウェーブ湧き
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < this.stage.maxEnemies) {
      const progress = Math.min(1, elapsedTime / this.stage.bossTime);
      const interval =
        this.stage.spawnIntervalBase -
        (this.stage.spawnIntervalBase - this.stage.spawnIntervalMin) * progress;
      this.spawnTimer = interval;

      const available = this.stage.enemies.filter((e) => elapsedTime >= e.minTime);
      const totalW = available.reduce((s, e) => s + e.weight, 0);
      let r = Math.random() * totalW;
      let chosen = available[0];
      for (const e of available) {
        r -= e.weight;
        if (r <= 0) {
          chosen = e;
          break;
        }
      }

      const count = progress > 0.55 ? 2 : 1;
      const waveTimeFactor = this.stage.isEndless
        ? 1 + elapsedTime / 95
        : 1 + Math.min(1.35, (elapsedTime / Math.max(120, this.stage.bossTime || 150)) * 1.15);
      for (let i = 0; i < count; i++) {
        this.spawnEnemy(chosen.kind, chosen.variant, player, {
          timeFactor: waveTimeFactor,
        });
      }
    }

    // 4. 敵移動・AI・攻撃・接触判定
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        this.enemies.splice(i, 1);
        continue;
      }

      e.animTime += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // 属性状態異常の更新
      if (e.vulnTimer > 0) {
        e.vulnTimer -= dt;
        if (e.vulnTimer <= 0) e.vulnMult = 1;
      }
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowPower = 0;
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.45;
          const bDmg = Math.max(2, Math.round(e.burnDps * 0.45));
          this.damageEnemy(e, bDmg, false, 0, 0, "#fb923c", e.burnSource || "fire");
          if (e.dead) {
            this.enemies.splice(i, 1);
            continue;
          }
        }
      }

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aimAngle = Math.atan2(dy, dx);
      if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;

      const isFrozen = e.freezeTimer > 0;
      const isStunned = e.stunTimer > 0;
      if (isFrozen) {
        e.freezeTimer -= dt;
      }
      if (isStunned) {
        e.stunTimer -= dt;
      }
      if (!isFrozen && !isStunned) {
        const moveDt = dt * (e.slowTimer > 0 ? Math.max(0.35, 1 - (e.slowPower || 0.3)) : 1);
        if (e.isBoss) {
          this.updateBossAI(e, moveDt, dx, dy, dist, aimAngle, player);
        } else if (e.isGoldenRare) {
          e.fleeTimer -= dt;
          if (e.fleeTimer <= 0) {
            this.addFloatingText(e.x, e.y - 16, "💨 逃げられた！", "#fde047");
            this.enemies.splice(i, 1);
            continue;
          }
          const wobble = Math.sin(e.animTime * 3.8) * 0.55;
          const fleeAng = dist > 400 ? aimAngle + Math.PI * 0.5 + wobble * 0.4 : aimAngle + Math.PI + wobble;
          e.x += Math.cos(fleeAng) * e.speed * moveDt;
          e.y += Math.sin(fleeAng) * e.speed * moveDt;
          if (Math.abs(Math.cos(fleeAng)) > 0.1) e.facing = Math.cos(fleeAng) > 0 ? 1 : -1;
        } else if (e.kind === "skeleton") {
          // スケルトン：中距離を保ちながら骨弾を投げる
          const keepDist = 175;
          if (dist > keepDist + 20) {
            e.x += (dx / dist) * e.speed * moveDt;
            e.y += (dy / dist) * e.speed * moveDt;
          } else if (dist < keepDist - 35) {
            e.x -= (dx / dist) * e.speed * 0.55 * moveDt;
            e.y -= (dy / dist) * e.speed * 0.55 * moveDt;
          }
          e.shootTimer -= moveDt;
          if (e.shootTimer <= 0 && dist < 340) {
            e.shootTimer = 2.6 + Math.random() * 0.8;
            sound.playEnemyShot();
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle,
              speed: 195,
              dmg: Math.round(e.atk * 0.9),
              radius: 6,
              color: "#f8fafc",
              style: "bone",
              life: 2.5,
            });
          }
        } else if (e.kind === "jellyfish") {
          // 発光クラゲ：中距離を保ちつつ水泡弾を放つ
          const keepDist = 170;
          if (dist > keepDist + 22) {
            e.x += (dx / dist) * e.speed * moveDt;
            e.y += (dy / dist) * e.speed * moveDt;
          } else if (dist < keepDist - 35) {
            e.x -= (dx / dist) * e.speed * 0.5 * moveDt;
            e.y -= (dy / dist) * e.speed * 0.5 * moveDt;
          }
          e.shootTimer -= moveDt;
          if (e.shootTimer <= 0 && dist < 360) {
            e.shootTimer = 2.5 + Math.random() * 0.8;
            sound.playEnemyShot();
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle,
              speed: 175,
              dmg: Math.round(e.atk * 0.88),
              radius: 7,
              color: "#7dd3fc",
              style: "orb",
              life: 2.8,
            });
          }
        } else if (e.kind === "imp") {
          // 炎インプ：素早く接近しつつ火球弾を放つ
          e.x += (dx / dist) * e.speed * moveDt;
          e.y += (dy / dist) * e.speed * moveDt;
          e.shootTimer -= moveDt;
          if (e.shootTimer <= 0 && dist < 350) {
            e.shootTimer = 2.7 + Math.random() * 0.8;
            sound.playEnemyShot();
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle,
              speed: 220,
              dmg: Math.round(e.atk * 0.88),
              radius: 6,
              color: "#fb923c",
              style: "orb",
              life: 2.5,
            });
          }
        } else if (e.kind === "phantom_doll") {
          // ファントムドール：中距離を保ちつつ薔薇クリスタル弾を放つ
          const keepDist = 165;
          if (dist > keepDist + 20) {
            e.x += (dx / dist) * e.speed * moveDt;
            e.y += (dy / dist) * e.speed * moveDt;
          } else if (dist < keepDist - 35) {
            e.x -= (dx / dist) * e.speed * 0.55 * moveDt;
            e.y -= (dy / dist) * e.speed * 0.55 * moveDt;
          }
          e.shootTimer -= moveDt;
          if (e.shootTimer <= 0 && dist < 370) {
            e.shootTimer = 2.4 + Math.random() * 0.7;
            sound.playEnemyShot();
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle,
              speed: 215,
              dmg: Math.round(e.atk * 0.9),
              radius: 7,
              color: "#f472b6",
              style: "crystal",
              life: 2.6,
            });
          }
        } else {
          e.x += (dx / dist) * e.speed * moveDt;
          e.y += (dy / dist) * e.speed * moveDt;
        }
      }

      // ノックバック減衰
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= Math.pow(0.04, dt);
      e.vy *= Math.pow(0.04, dt);

      // プレイヤーとの接触判定
      if (e.atk > 0 && player.justDodgeWindow > 0 && !player.justDodgeUsed && dist < e.radius + player.radius + 8) {
        player.tryJustDodge(this);
      }
      if (e.atk > 0 && dist < e.radius + player.radius - 4) {
        const res = player.takeDamage(e.atk);
        if (res.dodged) {
          this.addFloatingText(player.x, player.y - 24, "MISS!", "#72efdd");
        } else if (res.hit) {
          this.addFloatingText(player.x, player.y - 24, `-${res.dmg}`, "#fb7185");
        }
      }
    }

    // 4.5 空間分割グリッドによる敵同士の押し出し最適化 O(N)
    this.resolveEnemySeparation();

    // 5. 敵弾更新＆プレイヤー被弾判定
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.rot += dt * 9;

      const dist = Math.hypot(player.x - p.x, player.y - p.y);
      if (player.justDodgeWindow > 0 && !player.justDodgeUsed && dist < player.radius + p.radius + 12) {
        player.tryJustDodge(this);
        i = Math.min(i, this.enemyProjectiles.length);
        continue;
      }
      if (dist < player.radius + p.radius - 2) {
        const res = player.takeDamage(p.dmg);
        if (res.dodged) {
          this.addFloatingText(player.x, player.y - 24, "MISS!", "#72efdd");
        } else if (res.hit) {
          this.addFloatingText(player.x, player.y - 24, `-${res.dmg}`, "#fb7185");
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // 6. 経験値ジェム吸引・回収
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      const pickupDist = this.distToPlayerPickup(player, g.x, g.y);

      if (g.magnetized || pickupDist < player.stats.pickupRange) {
        const pull = g.magnetized ? 540 : 340 + (player.stats.pickupRange - pickupDist) * 2;
        const dx = player.x - g.x;
        const dy = player.y + 10 - g.y;
        const pullDist = Math.hypot(dx, dy) || 1;
        g.x += (dx / pullDist) * pull * dt;
        g.y += (dy / pullDist) * pull * dt;
      }

      if (this.distToPlayerPickup(player, g.x, g.y) < 26) {
        sound.playGem();
        const leveled = player.addExp(g.exp);
        this.gems.splice(i, 1);
        if (leveled && onLevelUp) {
          onLevelUp();
        }
      }
    }

    // 6.5 属性オーブ吸引・回収
    for (let i = this.elementOrbs.length - 1; i >= 0; i--) {
      const orb = this.elementOrbs[i];
      orb.bob += dt * 5;
      const pickupDist = this.distToPlayerPickup(player, orb.x, orb.y);

      if (orb.magnetized || pickupDist < player.stats.pickupRange * 1.15) {
        const pull = orb.magnetized ? 540 : 350 + (player.stats.pickupRange - pickupDist) * 2;
        const dx = player.x - orb.x;
        const dy = player.y + 10 - orb.y;
        const pullDist = Math.hypot(dx, dy) || 1;
        orb.x += (dx / pullDist) * pull * dt;
        orb.y += (dy / pullDist) * pull * dt;
      }

      if (this.distToPlayerPickup(player, orb.x, orb.y) < 28) {
        sound.playElementOrb();
        const pts = orb.points;
        this.elementOrbs.splice(i, 1);
        if (onElementOrb) onElementOrb(pts);
      }
    }

    // 7. 宝箱回収（＆ボス直接報酬の通知）
    if (this.pendingBossLoot.length > 0) {
      const items = this.pendingBossLoot.splice(0);
      if (onChestOpened) {
        for (const item of items) {
          onChestOpened(item, { isBossReward: true });
        }
      }
    }
    for (let i = this.chests.length - 1; i >= 0; i--) {
      const c = this.chests[i];
      c.bob += dt * 4;
      const dist = this.distToPlayerPickup(player, c.x, c.y);
      if (dist < 32) {
        sound.playChest();
        const weights = { ...this.stage.rarityWeights };
        if (c.guaranteedRare) {
          weights.common = 0;
          weights.uncommon = Math.round(weights.uncommon * 0.5);
          weights.rare *= 2;
          weights.epic *= 2;
          weights.legendary *= 2;
        }
        const item = rollLootItem(weights, this.stage.stagePower, this.stage);
        this.lootEarned.push(item);
        this.chests.splice(i, 1);
        if (onChestOpened) onChestOpened(item);
      }
    }

    // 8. 回復ハート＆マグネット回収
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.bob += dt * 4.5;
      const dist = this.distToPlayerPickup(player, pk.x, pk.y);
      if (dist < 30) {
        if (pk.type === "heal") {
          const healAmt = Math.max(20, Math.round(player.stats.maxHp * 0.28));
          player.hp = Math.min(player.stats.maxHp, player.hp + healAmt);
          sound.playHeal();
          this.addFloatingText(player.x, player.y - 26, `+${healAmt} HP`, "#6ee7b7");
        } else if (pk.type === "magnet") {
          sound.playMagnet();
          for (const g of this.gems) g.magnetized = true;
          for (const o of this.elementOrbs) o.magnetized = true;
          this.addFloatingText(player.x, player.y - 26, "🧲 全アイテム回収！", "#72efdd");
        }
        this.pickups.splice(i, 1);
      }
    }

    // 9. ダメージ数値更新
    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const t = this.damageTexts[i];
      t.life -= dt;
      t.y -= 28 * dt;
      if (t.life <= 0) this.damageTexts.splice(i, 1);
    }
  }

  // 空間分割グリッド（セル64px・周囲3×3セル）で敵同士の重なりを O(N) 解消
  resolveEnemySeparation() {
    const enemies = this.enemies;
    const count = enemies.length;
    if (count < 2) return;

    const CELL = 64;
    const grid = new Map();
    const cellKey = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);

    for (let i = 0; i < count; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      const cx = Math.floor(e.x / CELL);
      const cy = Math.floor(e.y / CELL);
      const key = cellKey(cx, cy);
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push(i);
    }

    for (let i = 0; i < count; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      const cx = Math.floor(e.x / CELL);
      const cy = Math.floor(e.y / CELL);

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const bucket = grid.get(cellKey(cx + dx, cy + dy));
          if (!bucket) continue;
          for (let b = 0; b < bucket.length; b++) {
            const j = bucket[b];
            if (j <= i) continue;
            const o = enemies[j];
            if (o.dead) continue;
            const ox = e.x - o.x;
            const oy = e.y - o.y;
            const minD = (e.radius + o.radius) * 0.78;
            const dSq = ox * ox + oy * oy;
            if (dSq >= minD * minD) continue;
            if (dSq > 1e-6) {
              const od = Math.sqrt(dSq);
              const push = (minD - od) * 0.35;
              const nx = ox / od;
              const ny = oy / od;
              e.x += nx * push;
              e.y += ny * push;
              o.x -= nx * push;
              o.y -= ny * push;
            } else {
              const ang = Math.random() * Math.PI * 2;
              const push = minD * 0.2;
              e.x += Math.cos(ang) * push;
              e.y += Math.sin(ang) * push;
              o.x -= Math.cos(ang) * push;
              o.y -= Math.sin(ang) * push;
            }
          }
        }
      }
    }
  }

  updateBossAI(e, dt, dx, dy, dist, aimAngle, player) {
    const enraged = Boolean(e.bossEnraged);
    const actDt = enraged ? dt * 1.35 : dt;
    // 攻撃予兆（テレグラフ）カウント中の処理
    if (e.bossTelegraph) {
      const tg = e.bossTelegraph;
      tg.timer -= dt;
      if (tg.timer > 0) {
        // 予兆中はゆっくり構えて移動を抑える
        return;
      }
      e.bossTelegraph = null;
      if (tg.action === "dash") {
        e.bossDashActive = tg.dashDur || 0.55;
        e.dashVx = Math.cos(tg.angle) * e.speed * (tg.dashMult || 3.1);
        e.dashVy = Math.sin(tg.angle) * e.speed * (tg.dashMult || 3.1);
        if (enraged && e.kind === "king_slime") {
          sound.playEnemyShot();
          for (let k = 0; k < 6; k++) {
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: tg.angle + (Math.PI * 2 * k) / 6,
              speed: 185,
              dmg: Math.round(e.atk * 0.72),
              radius: 7,
              color: "#fb7185",
              style: "orb",
              life: 3.0,
            });
          }
        }
      } else if (tg.action === "treant_ring") {
        sound.playEnemyShot();
        const count = enraged ? 12 : 8;
        const offset = tg.phaseToggle ? Math.PI / count : 0;
        for (let k = 0; k < count; k++) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: offset + (Math.PI * 2 * k) / count,
            speed: 175,
            dmg: Math.round(e.atk * 0.8),
            radius: 7,
            color: "#a3e635",
            style: "orb",
            life: 3.4,
          });
        }
        if (this.enemies.length < 28 && tg.phaseToggle) {
          for (let s = 0; s < 2; s++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnEnemy("goblin", "forest", player, {
              timeFactor: 1.1,
              customPos: { x: e.x + Math.cos(ang) * 58, y: e.y + Math.sin(ang) * 58 },
            });
          }
        }
      } else if (tg.action === "dragon_breath") {
        sound.playEnemyShot();
        const spreads = enraged ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.26, 0, 0.26];
        for (const spread of spreads) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + spread,
            speed: 255,
            dmg: Math.round(e.atk * 0.85),
            radius: 8,
            color: "#38bdf8",
            style: "crystal",
            life: 3.0,
          });
        }
      } else if (tg.action === "dragon_ring") {
        sound.playEnemyShot();
        const count = enraged ? 14 : 10;
        for (let k = 0; k < count; k++) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + (Math.PI * 2 * k) / count,
            speed: 190,
            dmg: Math.round(e.atk * 0.78),
            radius: 7,
            color: "#c084fc",
            style: "crystal",
            life: 3.2,
          });
        }
      } else if (tg.action === "kraken_spray") {
        sound.playEnemyShot();
        const spreads = enraged ? [-0.44, -0.22, 0, 0.22, 0.44] : [-0.3, 0, 0.3];
        for (const spread of spreads) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + spread,
            speed: 235,
            dmg: Math.round(e.atk * 0.85),
            radius: 8,
            color: "#38bdf8",
            style: "orb",
            life: 3.0,
          });
        }
      } else if (tg.action === "kraken_ring") {
        sound.playEnemyShot();
        const count = enraged ? 12 : 8;
        for (let k = 0; k < count; k++) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + (Math.PI * 2 * k) / count,
            speed: 180,
            dmg: Math.round(e.atk * 0.78),
            radius: 7,
            color: "#67e8f9",
            style: "orb",
            life: 3.4,
          });
        }
      } else if (tg.action === "phoenix_breath") {
        sound.playEnemyShot();
        const spreads = enraged ? [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54] : [-0.42, -0.21, 0, 0.21, 0.42];
        for (const spread of spreads) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + spread,
            speed: 265,
            dmg: Math.round(e.atk * 0.84),
            radius: 8,
            color: "#f97316",
            style: "orb",
            life: 2.9,
          });
        }
      } else if (tg.action === "phoenix_ring") {
        sound.playEnemyShot();
        const count = enraged ? 16 : 12;
        for (let k = 0; k < count; k++) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + (Math.PI * 2 * k) / count,
            speed: 205,
            dmg: Math.round(e.atk * 0.78),
            radius: 7,
            color: "#fde047",
            style: "orb",
            life: 3.1,
          });
        }
      } else if (tg.action === "mirror_breath") {
        sound.playEnemyShot();
        const spreads = enraged ? [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54] : [-0.4, -0.2, 0, 0.2, 0.4];
        for (const spread of spreads) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + spread,
            speed: 275,
            dmg: Math.round(e.atk * 0.86),
            radius: 8,
            color: "#fde047",
            style: "crystal",
            life: 3.0,
          });
        }
      } else if (tg.action === "mirror_ring") {
        sound.playEnemyShot();
        const count = enraged ? 16 : 12;
        for (let k = 0; k < count; k++) {
          this.fireEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: tg.angle + (Math.PI * 2 * k) / count,
            speed: 200,
            dmg: Math.round(e.atk * 0.8),
            radius: 7,
            color: "#f472b6",
            style: "crystal",
            life: 3.2,
          });
        }
        if (this.enemies.length < 32 && tg.phaseToggle) {
          for (let s = 0; s < 2; s++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnEnemy("phantom_doll", "rose", player, {
              timeFactor: 1.15,
              customPos: { x: e.x + Math.cos(ang) * 64, y: e.y + Math.sin(ang) * 64 },
            });
          }
        }
      }
      return;
    }

    if (e.kind === "king_slime") {
      // キングスライム：突進チャージ（0.42秒の予兆ライン付き）
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= actDt;
        if (e.bossDashTimer <= 0 && dist < 360) {
          e.bossDashTimer = 4.0;
          e.bossTelegraph = {
            type: "dash",
            action: "dash",
            angle: aimAngle,
            range: Math.round(e.speed * 3.1 * 0.55),
            width: e.radius * 1.4,
            timer: 0.42,
            maxTimer: 0.42,
            dashDur: 0.55,
            dashMult: 3.1,
            color: "#fb7185",
          };
        }
      }
    } else if (e.kind === "treant") {
      // トレント：じわじわ迫りつつ、8方向胞子弾＆ゴブリン召喚（予兆付き）
      e.x += (dx / dist) * e.speed * dt;
      e.y += (dy / dist) * e.speed * dt;
      e.bossSkillTimer -= actDt;
      if (e.bossSkillTimer <= 0) {
        e.bossSkillTimer = 3.2;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        e.bossTelegraph = {
          type: "ring",
          action: "treant_ring",
          angle: e.bossPhaseToggle ? Math.PI / (enraged ? 12 : 8) : 0,
          spokes: enraged ? 12 : 8,
          range: 120,
          timer: 0.42,
          maxTimer: 0.42,
          phaseToggle: e.bossPhaseToggle,
          color: "#a3e635",
        };
      }
    } else if (e.kind === "crystal_dragon") {
      // クリスタルドラゴン：突進＋3-wayクリスタルブレス＆全方位シャード弾幕（予兆付き）
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= actDt;
        if (e.bossDashTimer <= 0 && dist < 380) {
          e.bossDashTimer = 5.2;
          e.bossTelegraph = {
            type: "dash",
            action: "dash",
            angle: aimAngle,
            range: Math.round(e.speed * 3.2 * 0.5),
            width: e.radius * 1.45,
            timer: 0.42,
            maxTimer: 0.42,
            dashDur: 0.5,
            dashMult: 3.2,
            color: "#fb7185",
          };
          return;
        }
      }

      e.bossSkillTimer -= actDt;
      if (e.bossSkillTimer <= 0 && e.bossDashActive <= 0) {
        e.bossSkillTimer = 2.4;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        if (e.bossPhaseToggle) {
          e.bossTelegraph = {
            type: "cone",
            action: "dragon_breath",
            angle: aimAngle,
            halfArc: 0.34,
            range: 240,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#38bdf8",
          };
        } else {
          e.bossTelegraph = {
            type: "ring",
            action: "dragon_ring",
            angle: aimAngle,
            spokes: enraged ? 14 : 10,
            range: 135,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#c084fc",
          };
        }
      }
    } else if (e.kind === "kraken_queen") {
      // クラーケン・ロード：突進＋3-way水弾＆8方向水泡リング
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= actDt;
        if (e.bossDashTimer <= 0 && dist < 380) {
          e.bossDashTimer = 4.8;
          e.bossTelegraph = {
            type: "dash",
            action: "dash",
            angle: aimAngle,
            range: Math.round(e.speed * 3.0 * 0.52),
            width: e.radius * 1.4,
            timer: 0.42,
            maxTimer: 0.42,
            dashDur: 0.52,
            dashMult: 3.0,
            color: "#38bdf8",
          };
          return;
        }
      }
      e.bossSkillTimer -= actDt;
      if (e.bossSkillTimer <= 0 && e.bossDashActive <= 0) {
        e.bossSkillTimer = 2.5;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        if (e.bossPhaseToggle) {
          e.bossTelegraph = {
            type: "cone",
            action: "kraken_spray",
            angle: aimAngle,
            halfArc: 0.38,
            range: 235,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#38bdf8",
          };
        } else {
          e.bossTelegraph = {
            type: "ring",
            action: "kraken_ring",
            angle: aimAngle,
            spokes: enraged ? 12 : 8,
            range: 130,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#67e8f9",
          };
        }
      }
    } else if (e.kind === "inferno_phoenix") {
      // 紅蓮の不死鳥イグニス：高速炎翼突進＋5-way火炎ブレス＆12方向炎リング
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= actDt;
        if (e.bossDashTimer <= 0 && dist < 410) {
          e.bossDashTimer = 4.6;
          e.bossTelegraph = {
            type: "dash",
            action: "dash",
            angle: aimAngle,
            range: Math.round(e.speed * 3.4 * 0.5),
            width: e.radius * 1.35,
            timer: 0.4,
            maxTimer: 0.4,
            dashDur: 0.5,
            dashMult: 3.4,
            color: "#f97316",
          };
          return;
        }
      }
      e.bossSkillTimer -= actDt;
      if (e.bossSkillTimer <= 0 && e.bossDashActive <= 0) {
        e.bossSkillTimer = 2.3;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        if (e.bossPhaseToggle) {
          e.bossTelegraph = {
            type: "cone",
            action: "phoenix_breath",
            angle: aimAngle,
            halfArc: 0.48,
            range: 260,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#f97316",
          };
        } else {
          e.bossTelegraph = {
            type: "ring",
            action: "phoenix_ring",
            angle: aimAngle,
            spokes: enraged ? 16 : 12,
            range: 145,
            timer: 0.4,
            maxTimer: 0.4,
            color: "#fde047",
          };
        }
      }
    } else if (e.kind === "grand_mirror_queen") {
      // 夢幻の鏡姫ミラージュ：ミラー突進＋5-way星光ブレス＆12方向薔薇リング＋ドール召喚
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= actDt;
        if (e.bossDashTimer <= 0 && dist < 420) {
          e.bossDashTimer = 4.4;
          e.bossTelegraph = {
            type: "dash",
            action: "dash",
            angle: aimAngle,
            range: Math.round(e.speed * 3.3 * 0.5),
            width: e.radius * 1.4,
            timer: 0.38,
            maxTimer: 0.38,
            dashDur: 0.5,
            dashMult: 3.3,
            color: "#f472b6",
          };
          return;
        }
      }
      e.bossSkillTimer -= actDt;
      if (e.bossSkillTimer <= 0 && e.bossDashActive <= 0) {
        e.bossSkillTimer = 2.2;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        if (e.bossPhaseToggle) {
          e.bossTelegraph = {
            type: "cone",
            action: "mirror_breath",
            angle: aimAngle,
            halfArc: 0.46,
            range: 270,
            timer: 0.38,
            maxTimer: 0.38,
            color: "#fde047",
          };
        } else {
          e.bossTelegraph = {
            type: "ring",
            action: "mirror_ring",
            angle: aimAngle,
            spokes: enraged ? 16 : 12,
            range: 150,
            timer: 0.38,
            maxTimer: 0.38,
            phaseToggle: true,
            color: "#f472b6",
          };
        }
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 0. バフ魔法陣（地面レイヤー）
    for (const c of this.magicCircles) {
      const pulse = 0.72 + Math.sin(c.rot * 2.5) * 0.16;
      ctx.save();
      ctx.translate(Math.round(c.x), Math.round(c.y));
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.14 * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.85 * pulse;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(c.rot);
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius - 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "18px system-ui, sans-serif";
      ctx.fillText(c.icon, 0, -4);
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#181024";
      ctx.strokeText(c.label, 0, 14);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(c.label, 0, 14);
      ctx.restore();
    }

    // 0.5 破壊可能フィールドオブジェクト（高精細PNG優先・木箱/苔壺/クリスタル/星結晶）
    for (const prop of this.fieldProps) {
      const px = Math.round(prop.x);
      const bobOffset = prop.theme === "astral" ? Math.sin(prop.bob * 1.4) * 2.5 : Math.sin(prop.bob) * 1.0;
      const py = Math.round(prop.y + bobOffset);
      const propSprite = getPropSprite(prop.theme);
      ctx.save();
      // 接地影
      ctx.fillStyle = "rgba(18, 12, 28, 0.36)";
      ctx.beginPath();
      ctx.ellipse(px, Math.round(prop.y + 15), 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 淡い底光り（視認性向上）
      const auraColor =
        prop.theme === "cave"
          ? "rgba(56, 189, 248, 0.22)"
          : prop.theme === "astral"
            ? "rgba(253, 224, 71, 0.24)"
            : prop.theme === "forest"
              ? "rgba(163, 230, 53, 0.16)"
              : prop.theme === "beach"
                ? "rgba(56, 189, 248, 0.22)"
                : prop.theme === "volcano"
                  ? "rgba(249, 115, 22, 0.26)"
                  : prop.theme === "closet"
                    ? "rgba(244, 114, 182, 0.24)"
                    : "rgba(255, 214, 130, 0.18)";
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(px, py, 21, 0, Math.PI * 2);
      ctx.fill();

      if (propSprite) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(propSprite, px - 20, py - 21, 40, 40);
        ctx.imageSmoothingEnabled = false;
      } else if (prop.theme === "cave") {
        ctx.fillStyle = "#0ea5e9";
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 16);
        ctx.lineTo(px + 12, py - 2);
        ctx.lineTo(px + 8, py + 12);
        ctx.lineTo(px - 8, py + 12);
        ctx.lineTo(px - 12, py - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (prop.theme === "astral") {
        ctx.fillStyle = "#a855f7";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 17);
        ctx.lineTo(px + 11, py + 1);
        ctx.lineTo(px, py + 13);
        ctx.lineTo(px - 11, py + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (prop.theme === "forest") {
        ctx.fillStyle = "#7c3f24";
        ctx.strokeStyle = "#2b160d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py + 1, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#a3e635";
        ctx.fillRect(px - 8, py - 12, 16, 5);
      } else if (prop.theme === "beach") {
        ctx.fillStyle = "#d99257";
        ctx.strokeStyle = "#3b1d14";
        ctx.lineWidth = 2;
        ctx.fillRect(px - 12, py - 10, 24, 20);
        ctx.strokeRect(px - 12, py - 10, 24, 20);
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(px - 6, py - 15, 12, 6);
      } else if (prop.theme === "volcano") {
        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 16);
        ctx.lineTo(px + 12, py + 4);
        ctx.lineTo(px - 12, py + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (prop.theme === "closet") {
        ctx.fillStyle = "#be185d";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.fillRect(px - 12, py - 10, 24, 20);
        ctx.strokeRect(px - 12, py - 10, 24, 20);
      } else {
        ctx.fillStyle = "#b45309";
        ctx.strokeStyle = "#3b1c0e";
        ctx.lineWidth = 2;
        ctx.fillRect(px - 12, py - 11, 24, 22);
        ctx.strokeRect(px - 12, py - 11, 24, 22);
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 10, py - 9);
        ctx.lineTo(px + 10, py + 9);
        ctx.moveTo(px + 10, py - 9);
        ctx.lineTo(px - 10, py + 9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 0.6 破壊パーティクル描画
    for (const d of this.propDebris) {
      const t = Math.max(0, d.life / d.maxLife);
      ctx.save();
      ctx.globalAlpha = t;
      if (d.type === "ring") {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius * (0.4 + (1 - t) * 0.75), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.strokeStyle = "#181024";
        ctx.lineWidth = 1;
        ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
        ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size);
      }
      ctx.restore();
    }

    // 経験値ジェム
    for (const g of this.gems) {
      const color = g.tier === "red" ? "#fb7185" : g.tier === "green" ? "#4ade80" : "#38bdf8";
      ctx.fillStyle = "#181024";
      ctx.fillRect(Math.round(g.x - 5), Math.round(g.y - 6), 10, 12);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(g.x - 4), Math.round(g.y - 5), 8, 10);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(g.x - 2), Math.round(g.y - 3), 2, 3);
    }

    // 属性オーブ（経験値ジェムと区別しやすい光る多角オーブ）
    for (const orb of this.elementOrbs) {
      const ox = Math.round(orb.x);
      const oy = Math.round(orb.y + Math.sin(orb.bob) * 2.5);
      const r = orb.big ? 9 : 6;
      ctx.save();
      ctx.fillStyle = "rgba(216, 180, 254, 0.35)";
      ctx.beginPath();
      ctx.arc(ox, oy, r + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c084fc";
      ctx.beginPath();
      ctx.moveTo(ox, oy - r);
      ctx.lineTo(ox + r, oy);
      ctx.lineTo(ox, oy + r);
      ctx.lineTo(ox - r, oy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 2, oy - 2, 3, 3);
      ctx.restore();
    }

    // 回復ハート・マグネット
    for (const pk of this.pickups) {
      const by = Math.sin(pk.bob) * 3;
      const pulse = 0.22 + (Math.sin(pk.bob * 1.4) + 1) * 0.06;
      const x = Math.round(pk.x);
      const y = Math.round(pk.y + by);
      const sprite = getPickupSprite(pk.type);

      // 足元の小さな影
      ctx.fillStyle = "rgba(18, 12, 28, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x, Math.round(pk.y + 14), 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 光のオーラ
      ctx.fillStyle = pk.type === "heal"
        ? `rgba(255, 111, 165, ${pulse.toFixed(2)})`
        : `rgba(114, 239, 221, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();

      if (sprite) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sprite, x - 16, y - 16, 32, 32);
        ctx.imageSmoothingEnabled = false;
      } else if (pk.type === "heal") {
        // フォールバック：ドット絵ハート
        ctx.fillStyle = "#5c1630";
        ctx.fillRect(x - 7, y - 5, 14, 9);
        ctx.fillStyle = "#ff4d7e";
        ctx.fillRect(x - 6, y - 6, 5, 6);
        ctx.fillRect(x + 1, y - 6, 5, 6);
        ctx.fillRect(x - 4, y, 8, 4);
        ctx.fillRect(x - 2, y + 4, 4, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - 4, y - 4, 2, 2);
      } else {
        // フォールバック：マグネット
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(x - 6, y - 6, 4, 10);
        ctx.fillRect(x + 2, y - 6, 4, 10);
        ctx.fillRect(x - 6, y + 2, 12, 4);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(x - 6, y - 6, 4, 3);
        ctx.fillRect(x + 2, y - 6, 4, 3);
      }
    }

    // 宝箱
    const chestSprite = getChestSprite();
    const usePngSprites = isEnemyPngReady();
    for (const c of this.chests) {
      const bobY = Math.sin(c.bob) * 3;
      ctx.fillStyle = "rgba(255, 209, 102, 0.25)";
      ctx.beginPath();
      ctx.arc(c.x, c.y + bobY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = usePngSprites;
      if (usePngSprites) {
        ctx.drawImage(chestSprite, Math.round(c.x - 18), Math.round(c.y - 18 + bobY), 36, 36);
      } else {
        ctx.drawImage(chestSprite, Math.round(c.x - 16), Math.round(c.y - 12 + bobY), 32, 24);
      }
      ctx.imageSmoothingEnabled = false;
    }

    // ボス攻撃予兆（テレグラフ）描画（地面レイヤー）
    for (const e of this.enemies) {
      if (!e.bossTelegraph) continue;
      const tg = e.bossTelegraph;
      const progress = 1 - Math.max(0, tg.timer / tg.maxTimer);
      const pulse = 0.55 + Math.sin(progress * Math.PI * 4) * 0.25;
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y));
      if (tg.type === "dash") {
        ctx.rotate(tg.angle);
        const w = tg.width || 48;
        ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
        ctx.fillRect(0, -w / 2, tg.range, w);
        ctx.fillStyle = `rgba(244, 63, 94, ${(0.28 + progress * 0.35).toFixed(2)})`;
        ctx.fillRect(0, -w / 2, tg.range * progress, w);
        ctx.strokeStyle = `rgba(255, 196, 210, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(0, -w / 2, tg.range, w);
      } else if (tg.type === "cone") {
        ctx.rotate(tg.angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, tg.range, -tg.halfArc, tg.halfArc);
        ctx.closePath();
        ctx.fillStyle = "rgba(244, 63, 94, 0.18)";
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, tg.range * progress, -tg.halfArc, tg.halfArc);
        ctx.closePath();
        ctx.fillStyle = "rgba(251, 113, 133, 0.35)";
        ctx.fill();
        ctx.strokeStyle = tg.color || "#fb7185";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, tg.range, -tg.halfArc, tg.halfArc);
        ctx.closePath();
        ctx.stroke();
      } else if (tg.type === "ring") {
        ctx.beginPath();
        ctx.arc(0, 0, tg.range, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(244, 63, 94, 0.14)";
        ctx.fill();
        ctx.strokeStyle = `rgba(251, 113, 133, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, tg.range * progress, 0, Math.PI * 2);
        ctx.strokeStyle = tg.color || "#fde047";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        const spokes = tg.spokes || 8;
        ctx.strokeStyle = "rgba(255, 228, 230, 0.55)";
        ctx.lineWidth = 1.5;
        for (let k = 0; k < spokes; k++) {
          const ang = (tg.angle || 0) + (Math.PI * 2 * k) / spokes;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
          ctx.lineTo(Math.cos(ang) * tg.range, Math.sin(ang) * tg.range);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 敵本体
    for (const e of this.enemies) {
      const animSpeed =
        e.kind === "bat" ||
        e.kind === "wolf" ||
        e.kind === "crystal_dragon" ||
        e.kind === "jellyfish" ||
        e.kind === "imp" ||
        e.kind === "phantom_doll" ||
        e.kind === "inferno_phoenix" ||
        e.kind === "grand_mirror_queen"
          ? 7
          : 4;
      const frameIdx = Math.floor(e.animTime * animSpeed) % 2;
      const sprite = getEnemySprite(e.kind, e.variant, frameIdx, e.hitFlash > 0);
      const enemyUsePng = isEnemyPngReady(e.kind);
      const size = 16 * e.scale;

      // 影
      ctx.fillStyle = "rgba(15, 10, 24, 0.32)";
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + size * 0.38, size * 0.34, size * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // エリートオーラ
      if (e.isElite) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      // ゴールデンスライム：黄金オーラ＆キラキラ星粒
      if (e.isGoldenRare) {
        const gPulse = e.radius + 7 + Math.sin(e.animTime * 9) * 3;
        ctx.save();
        const gg = ctx.createRadialGradient(e.x, e.y, e.radius * 0.3, e.x, e.y, gPulse + 8);
        gg.addColorStop(0, "rgba(254, 240, 138, 0.5)");
        gg.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(e.x, e.y, gPulse + 8, 0, Math.PI * 2);
        ctx.fill();
        for (let s = 0; s < 4; s++) {
          const ang = e.animTime * 4 + (Math.PI * 2 * s) / 4;
          const sx = e.x + Math.cos(ang) * (e.radius + 6);
          const sy = e.y + Math.sin(ang) * (e.radius + 4);
          ctx.fillStyle = s % 2 === 0 ? "#fef08a" : "#ffffff";
          ctx.fillRect(Math.round(sx - 1.5), Math.round(sy - 1.5), 3, 3);
        }
        ctx.restore();
      }
      // ボス怒りフェーズオーラ（背面：足元楕円波紋＋熱気グロウ＋立ち上る闘気フレア）
      if (e.isBoss && e.bossEnraged) {
        const t = e.animTime;
        const footY = e.y + size * 0.34;
        const rx = size * 0.46;
        const ry = size * 0.19;
        ctx.save();

        // 1. 足元の放射グラデーションオーラ
        ctx.save();
        ctx.translate(e.x, footY);
        ctx.scale(1, ry / rx);
        const groundGrad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx * 1.15);
        groundGrad.addColorStop(0, "rgba(253, 224, 71, 0.28)");
        groundGrad.addColorStop(0.45, "rgba(249, 115, 22, 0.24)");
        groundGrad.addColorStop(0.8, "rgba(225, 29, 72, 0.16)");
        groundGrad.addColorStop(1, "rgba(225, 29, 72, 0)");
        ctx.fillStyle = groundGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. 2位相で外へ広がりながら薄れる足元の楕円波紋
        for (const phaseOffset of [0, 0.5]) {
          const p = (t * 1.1 + phaseOffset) % 1;
          const alpha = (1 - p) * 0.6;
          ctx.strokeStyle = `rgba(251, 113, 133, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(1, 3 * (1 - p));
          ctx.beginPath();
          ctx.ellipse(e.x, footY, rx * (0.72 + p * 0.65), ry * (0.72 + p * 0.65), 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 3. 背後の輪郭なし熱気グロウ
        const glowR = size * (0.62 + Math.sin(t * 7) * 0.04);
        const backGrad = ctx.createRadialGradient(e.x, e.y - size * 0.04, size * 0.1, e.x, e.y - size * 0.04, glowR);
        backGrad.addColorStop(0, "rgba(251, 113, 133, 0.28)");
        backGrad.addColorStop(0.55, "rgba(249, 115, 22, 0.12)");
        backGrad.addColorStop(1, "rgba(225, 29, 72, 0)");
        ctx.fillStyle = backGrad;
        ctx.beginPath();
        ctx.arc(e.x, e.y - size * 0.04, glowR, 0, Math.PI * 2);
        ctx.fill();

        // 4. 立ち上る闘気フレア（8本・加算発光）
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < 8; k++) {
          const seed = k * 1.37;
          const p = (t * 1.45 + (k * 0.125)) % 1;
          const spread = Math.sin(seed * 2.1 + t * 3.2) * (size * 0.34);
          const fx = e.x + spread;
          const fy = footY - p * size * 0.85;
          const fw = (1 - p * 0.72) * (size * 0.11);
          const fh = (1 - p * 0.45) * (size * 0.28);
          const alpha = Math.sin(p * Math.PI) * 0.68;

          ctx.fillStyle = `rgba(225, 29, 72, ${(alpha * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(fx, fy - fh);
          ctx.quadraticCurveTo(fx + fw, fy - fh * 0.2, fx, fy + fh * 0.25);
          ctx.quadraticCurveTo(fx - fw, fy - fh * 0.2, fx, fy - fh);
          ctx.fill();

          ctx.fillStyle = k % 2 === 0
            ? `rgba(253, 224, 71, ${(alpha * 0.65).toFixed(3)})`
            : `rgba(251, 146, 60, ${(alpha * 0.75).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(fx, fy - fh * 0.72);
          ctx.quadraticCurveTo(fx + fw * 0.55, fy - fh * 0.16, fx, fy + fh * 0.14);
          ctx.quadraticCurveTo(fx - fw * 0.55, fy - fh * 0.16, fx, fy - fh * 0.72);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sprite) {
        ctx.save();
        ctx.translate(Math.round(e.x), Math.round(e.y));
        // PNG版は全敵右向き統一、レガシー16x16時のみ wolf を反転
        const flip = enemyUsePng ? e.facing : e.kind === "wolf" ? (e.facing > 0 ? -1 : 1) : e.facing;
        ctx.scale(flip, 1);
        ctx.imageSmoothingEnabled = enemyUsePng;
        if (e.isGoldenRare) {
          ctx.filter = "sepia(1) saturate(5) hue-rotate(8deg) brightness(1.25)";
        }
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      }

      // ボス怒りフェーズ前面スパーク（手前を舞い上がる火の粉5粒）
      if (e.isBoss && e.bossEnraged) {
        const t = e.animTime;
        ctx.save();
        for (let k = 0; k < 5; k++) {
          const p = (t * 1.2 + k * 0.2) % 1;
          const sx = e.x + Math.sin(t * 2.8 + k * 2.1) * (size * 0.36);
          const sy = e.y + size * 0.26 - p * size * 0.82;
          const alpha = Math.sin(p * Math.PI) * 0.9;
          const ps = k % 2 === 0 ? 3 : 2;
          ctx.fillStyle = k % 2 === 0
            ? `rgba(253, 224, 71, ${alpha.toFixed(3)})`
            : `rgba(251, 146, 60, ${alpha.toFixed(3)})`;
          ctx.fillRect(Math.round(sx - ps / 2), Math.round(sy - ps / 2), ps, ps);
        }
        ctx.restore();
      }

      // スタン（気絶）演出：頭上に回転する黄色い星
      if (e.stunTimer > 0) {
        ctx.save();
        const starBaseY = e.y - size * 0.42;
        for (let s = 0; s < 3; s++) {
          const ang = e.animTime * 6 + (s * Math.PI * 2) / 3;
          const sx = e.x + Math.cos(ang) * (e.radius * 0.65);
          const sy = starBaseY + Math.sin(ang) * 4;
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
        }
        ctx.restore();
      }

      // 属性状態異常のビジュアル表示（凍結・炎上・スロー）
      if (e.freezeTimer > 0) {
        ctx.fillStyle = "rgba(125, 211, 252, 0.48)";
        ctx.fillRect(Math.round(e.x - e.radius), Math.round(e.y - e.radius), e.radius * 2, e.radius * 2);
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(e.x - e.radius), Math.round(e.y - e.radius), e.radius * 2, e.radius * 2);
      }
      if (e.burnTimer > 0) {
        const fy = Math.round(e.y - e.radius - ((e.animTime * 22) % 10));
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(Math.round(e.x - 5), fy, 4, 6);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(Math.round(e.x + 2), fy + 2, 4, 5);
      }
      if (e.slowTimer > 0 && e.freezeTimer <= 0) {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(Math.round(e.x - e.radius * 0.6), Math.round(e.y + e.radius * 0.4), 4, 5);
      }

      // ミニHPバー（ゴールデンスライムは残り逃走時間の黄金バーも上段に表示）
      if (e.isGoldenRare && e.maxFleeTimer > 0) {
        const bw = 38;
        const bx = Math.round(e.x - bw / 2);
        const by = Math.round(e.y - size / 2 - 13);
        ctx.fillStyle = "#181024";
        ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(bx, by, Math.max(0, Math.round(bw * (e.fleeTimer / e.maxFleeTimer))), 3);
      }
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = e.isElite ? 44 : 26;
        const bx = Math.round(e.x - bw / 2);
        const by = Math.round(e.y - size / 2 - 6);
        ctx.fillStyle = "#181024";
        ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
        ctx.fillStyle = e.isElite ? "#fbbf24" : "#fb7185";
        ctx.fillRect(bx, by, Math.max(0, Math.round(bw * (e.hp / e.maxHp))), 4);
      }
    }

    // 敵弾描画
    for (const p of this.enemyProjectiles) {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      if (p.style === "bone") {
        ctx.rotate(p.rot);
        ctx.fillStyle = "#1f1b2e";
        ctx.fillRect(-7, -3, 14, 6);
        ctx.fillStyle = p.color;
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillRect(-7, -4, 3, 8);
        ctx.fillRect(4, -4, 3, 8);
      } else if (p.style === "crystal") {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.radius + 4, 0);
        ctx.lineTo(0, -p.radius + 1);
        ctx.lineTo(-p.radius - 2, 0);
        ctx.lineTo(0, p.radius - 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-2, -2, p.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // ダメージポップアップ
    ctx.textAlign = "center";
    for (const t of this.damageTexts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.font = `900 ${t.size}px system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1b1026";
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
    }

    ctx.restore();
  }

  // 画面外の宝箱・ゴールデンスライム方向インジケータ
  drawOffscreenIndicators(ctx, player, viewW, viewH, animClock = 0) {
    if (!player || !viewW || !viewH) return;

    const cx = viewW / 2;
    const cy = viewH / 2;
    const offscreen = [];
    for (const c of this.chests) {
      const dx = c.x - player.x;
      const dy = c.y - player.y;
      const sx = cx + dx;
      const sy = cy + dy;
      if (sx >= 24 && sx <= viewW - 24 && sy >= 24 && sy <= viewH - 24) {
        continue;
      }
      offscreen.push({
        x: c.x,
        y: c.y,
        guaranteedRare: Boolean(c.guaranteedRare),
        isGoldenRare: false,
        dx,
        dy,
        dist: Math.hypot(dx, dy),
      });
    }
    for (const e of this.enemies) {
      if (!e.isGoldenRare || e.dead) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const sx = cx + dx;
      const sy = cy + dy;
      if (sx >= 24 && sx <= viewW - 24 && sy >= 24 && sy <= viewH - 24) {
        continue;
      }
      offscreen.push({
        x: e.x,
        y: e.y,
        guaranteedRare: false,
        isGoldenRare: true,
        dx,
        dy,
        dist: Math.hypot(dx, dy),
      });
    }
    if (offscreen.length === 0) return;

    offscreen.sort(
      (a, b) =>
        Number(b.isGoldenRare) - Number(a.isGoldenRare) ||
        Number(b.guaranteedRare) - Number(a.guaranteedRare) ||
        a.dist - b.dist
    );
    const visible = offscreen.slice(0, 8);

    const marginX = Math.min(34, viewW * 0.12);
    const marginTop = Math.min(92, Math.max(56, viewH * 0.14));
    const marginBottom = Math.min(56, viewH * 0.12);
    const halfW = Math.max(24, cx - marginX);
    const halfTop = Math.max(24, cy - marginTop);
    const halfBottom = Math.max(24, viewH - marginBottom - cy);

    const chestSprite = getChestSprite();
    const usePngSprites = isEnemyPngReady();

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const item of visible) {
      const { dx, dy, dist } = item;
      const tx = Math.abs(dx) > 1e-4 ? halfW / Math.abs(dx) : Infinity;
      const ty = dy < -1e-4 ? halfTop / -dy : dy > 1e-4 ? halfBottom / dy : Infinity;
      const tScale = Math.min(tx, ty);
      const ix = cx + dx * tScale;
      const iy = cy + dy * tScale;
      const ang = Math.atan2(dy, dx);

      const color = item.guaranteedRare ? "#fde047" : "#fbbf24";
      const glow = "rgba(251, 191, 36, 0.32)";
      const r = 17;

      const pulse = 1 + Math.sin(animClock * 6) * 0.06;
      const pr = r * pulse;

      // 外側グロー
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ix, iy, pr + 4, 0, Math.PI * 2);
      ctx.fill();

      // 方向矢印
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.strokeStyle = "#181024";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pr + 10, 0);
      ctx.lineTo(pr + 2, -5.5);
      ctx.lineTo(pr + 2, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 丸バッジ本体
      ctx.fillStyle = "rgba(28, 18, 42, 0.88)";
      ctx.beginPath();
      ctx.arc(ix, iy, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // 中央アイコン
      if (item.isGoldenRare) {
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.fillStyle = "#fef08a";
        ctx.fillText("✨", Math.round(ix), Math.round(iy + 1));
      } else if (chestSprite) {
        if (usePngSprites) {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(chestSprite, Math.round(ix - 11), Math.round(iy - 11), 22, 22);
        } else {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(chestSprite, Math.round(ix - 10), Math.round(iy - 7.5), 20, 15);
        }
      }

      // 距離表示
      const distText = `${Math.max(1, Math.round(dist / 32))}m`;
      const tyLabel = iy + r + 10 > viewH - 8 ? iy - r - 5 : iy + r + 10;
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#181024";
      ctx.strokeText(distText, Math.round(ix), Math.round(tyLabel));
      ctx.fillStyle = "#ffffff";
      ctx.fillText(distText, Math.round(ix), Math.round(tyLabel));
    }

    ctx.restore();
  }
}
