// プレイヤー移動・ステータス合算・5武器種の自動攻撃＆エフェクト

import { WEAPON_TYPES, getEffectiveItemStats, getActiveSeriesBonuses, getWeaponUniqueEffect, getWeaponHoldProfile } from "./items.js?v=0.3.0";
import { CHAR_W, CHAR_H, WALK_FRAME_COUNT, WALK_ANIM_FPS } from "./sprites.js?v=0.3.0";
import { sound } from "./audio.js?v=0.3.0";

// レベルアップ時の一時強化プール
export const LEVELUP_UPGRADES = [
  {
    id: "atk_up",
    icon: "⚔️",
    title: "攻撃力 +20%",
    desc: "このバトル中の攻撃力が20%上昇する。",
    apply: (b) => { b.atkMult += 0.2; },
  },
  {
    id: "aspd_up",
    icon: "⚡",
    title: "攻撃速度 +15%",
    desc: "武器の自動攻撃の間隔がさらに短くなる。",
    apply: (b) => { b.attackSpeed += 0.15; },
  },
  {
    id: "reach_up",
    icon: "🌀",
    title: "攻撃範囲 +18%",
    desc: "武器のリーチと魔法爆発範囲が広がる。",
    apply: (b) => { b.reachMult += 0.18; },
  },
  {
    id: "spd_up",
    icon: "👟",
    title: "移動速度 +15%",
    desc: "移動スピードが上がり回避しやすくなる。",
    apply: (b) => { b.moveSpeedMult += 0.15; },
  },
  {
    id: "crit_up",
    icon: "💥",
    title: "クリティカル率 +10%",
    desc: "1.8倍ダメージのクリティカルが出やすくなる。",
    apply: (b) => { b.critRate += 0.1; },
  },
  {
    id: "heal_max",
    icon: "💖",
    title: "HP25%回復＆最大HP +25",
    desc: "最大HPが+25増え、最大HPの25%ぶん体力を回復する。",
    apply: (b, player) => {
      b.maxHpFlat += 25;
      player.recalcStats();
      player.hp = Math.min(player.stats.maxHp, player.hp + Math.round(player.stats.maxHp * 0.25));
    },
  },
  {
    id: "pickup_up",
    icon: "🧲",
    title: "ジェム回収範囲 +15%",
    desc: "離れた経験値ジェムを一気に吸い寄せる。",
    apply: (b) => { b.pickupMult += 0.15; },
  },
  {
    id: "dash_cd",
    icon: "💨",
    title: "回避CD -18%",
    desc: "回避ステップのクールダウンを短縮する（最大60%短縮）。",
    apply: (b) => { b.dashCdReduce = Math.min(0.6, (b.dashCdReduce || 0) + 0.18); },
  },
  {
    id: "elem_orb",
    icon: "🔮",
    title: "属性オーブ効率 +30%",
    desc: "属性オーブ回収時の属性ゲージ上昇量が増える。",
    apply: (b) => { b.elemOrbMult = (b.elemOrbMult || 1) + 0.3; },
  },
  {
    id: "counter_nova",
    icon: "💥",
    title: "被弾時反撃ノヴァ",
    desc: "ダメージを受けた時、周囲に衝撃波を放ち敵弾を消去する。",
    apply: (b) => { b.counterNovaLv = (b.counterNovaLv || 0) + 1; },
  },
  {
    id: "boss_slayer",
    icon: "👑",
    title: "ボス・エリート特効 +25%",
    desc: "ボスおよびエリート敵への与ダメージが25%上昇する。",
    apply: (b) => { b.bossDmgMult = (b.bossDmgMult || 1) + 0.25; },
  },
  {
    id: "kill_leech",
    icon: "🩸",
    title: "撃破時HP微回復",
    desc: "敵を倒すたびに一定確率でHPが回復する（重ねがけで確率・量UP）。",
    apply: (b) => { b.killLeechLv = (b.killLeechLv || 0) + 1; },
  },
];

// 装備一式＋有効な実績パッシブから基本ステータス（拠点表示用にも使用）を計算
export function calculateEquipmentStats(equippedItems, achievementPassives = []) {
  const stats = {
    maxHp: 90,
    atk: 7,
    def: 1,
    moveSpeed: 135,
    attackSpeed: 0, // 追加倍率 (例: 0.15 = +15%)
    critRate: 0.04,
    dodge: 0.01,
    pickupRange: 64,
    reachPct: 0,
    expBonus: 0,
    goldBonus: 0,
    dashCdReduce: 0,
  };
  let atkPctBonus = 0;

  for (const item of Object.values(equippedItems)) {
    if (!item) continue;
    const eff = getEffectiveItemStats(item);
    for (const [k, v] of Object.entries(eff)) {
      if (k in stats) stats[k] += v;
    }
    for (const op of item.randomOps || []) {
      if (op.key in stats) stats[op.key] += op.value;
    }
  }

  // シリーズセット効果を加算
  const activeSeries = getActiveSeriesBonuses(equippedItems);
  for (const entry of activeSeries) {
    for (const bonus of entry.unlockedBonuses) {
      for (const [k, v] of Object.entries(bonus.stats || {})) {
        if (k in stats) stats[k] += v;
      }
    }
    if (entry.fullSetBonus?.stats) {
      for (const [k, v] of Object.entries(entry.fullSetBonus.stats)) {
        if (k in stats) stats[k] += v;
      }
    }
  }
  stats.activeSeries = activeSeries;
  stats.fullSetBonuses = activeSeries
    .filter((e) => e.fullSetBonus)
    .map((e) => ({ series: e.series, bonus: e.fullSetBonus }));

  // 有効な実績パッシブ効果を加算
  const activePassives = Array.isArray(achievementPassives) ? achievementPassives : [];
  for (const ach of activePassives) {
    for (const [k, v] of Object.entries(ach?.passive?.stats || {})) {
      if (k === "atkPct") {
        atkPctBonus += v;
      } else if (k in stats) {
        stats[k] += v;
      }
    }
  }
  if (atkPctBonus > 0) {
    stats.atk = Math.round(stats.atk * (1 + atkPctBonus));
  }
  stats.activeAchievementPassives = activePassives;

  const weapon = equippedItems.weapon;
  const wType = WEAPON_TYPES[weapon?.weaponType || "sword"] || WEAPON_TYPES.sword;
  stats.weaponType = wType;
  let weaponReachMult = 1;
  if (weapon?.spriteId === "angel_rapier") weaponReachMult = 1.25;
  else if (weapon?.spriteId === "devil_scythe") weaponReachMult = 1.15;
  else if (weapon?.spriteId === "kunai") weaponReachMult = 2.4;
  stats.reach = Math.round(wType.reach * (1 + stats.reachPct) * weaponReachMult);
  stats.attackInterval = Number(Math.max(0.65, (wType.attackInterval * 2.3) / (1 + stats.attackSpeed)).toFixed(2));
  stats.critRate = Math.min(0.85, stats.critRate);
  stats.dodge = Math.min(0.45, stats.dodge);
  stats.pickupRange = Math.min(150, Math.round(stats.pickupRange));

  return stats;
}

export class Player {
  constructor(equippedItems, spriteCache, elementSys = null, achievementPassives = []) {
    this.equippedItems = equippedItems;
    this.visualWeapon = equippedItems.weapon || null;
    this.spriteCache = spriteCache;
    this.elementSys = elementSys;
    this.achievementPassives = Array.isArray(achievementPassives) ? achievementPassives : [];
    this.x = 0;
    this.y = 0;
    this.radius = 16;
    this.facing = 1; // 1: 右, -1: 左
    this.isMoving = false;
    this.animTime = 0;

    // バトル内一時強化
    this.buffs = {
      atkMult: 1,
      attackSpeed: 0,
      reachMult: 1,
      moveSpeedMult: 1,
      critRate: 0,
      maxHpFlat: 0,
      pickupMult: 1,
      dashCdReduce: 0,
      elemOrbMult: 1,
      counterNovaLv: 0,
      bossDmgMult: 1,
      killLeechLv: 0,
    };
    this.upgradeCounts = {};
    this.tempBuffs = { atk: 0, aspd: 0, speed: 0 };

    this.level = 1;
    this.exp = 0;
    this.nextExp = 24;

    this.stats = {};
    this.recalcStats();
    this.hp = this.stats.maxHp;

    this.invulnTimer = 0;
    this.hurtAnim = 0; // 0..1 被弾表情＆のけぞり残り
    this.dashCooldown = 0;
    this.dashCooldownMax = Math.max(1.2, Number((3.2 * (1 - Math.min(0.6, this.stats.dashCdReduce || 0))).toFixed(2)));
    this.dashReadyFlash = 0;
    this.dashTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.justDodgeWindow = 0;
    this.justDodgeUsed = false;
    this.justDodgeCount = 0;
    this.dashTrail = [];
    this._trailCanvas = null;
    this._trailCtx = null;
    this._setTimers = new Map();
    this._setProjectiles = [];
    this._pendingDashShock = false;
    this._pendingCounterNova = false;
    this._lastSeenKills = 0;
    this.attackCooldown = 0.25;
    this.attackAnim = 0; // 0..1 攻撃モーション残り
    this.attackDir = 0; // ラジアン
    this.swingSign = 1;

    // アクティブな斬撃エフェクト＆魔法弾
    this.effects = [];
    this.projectiles = [];
  }

  recalcStats() {
    const base = calculateEquipmentStats(this.equippedItems, this.achievementPassives);
    const elemBonus = this.elementSys
      ? this.elementSys.getStatBonuses()
      : { atkMult: 1, attackSpeed: 0, moveSpeedMult: 1 };
    const prevMax = this.stats.maxHp || base.maxHp;
    const maxHp = Math.round(base.maxHp + this.buffs.maxHpFlat);
    const totalAspd = base.attackSpeed + this.buffs.attackSpeed + elemBonus.attackSpeed + (this.tempBuffs.aspd > 0 ? 0.35 : 0);
    const tempAtkMult = this.tempBuffs.atk > 0 ? 1.35 : 1;
    const tempSpdMult = this.tempBuffs.speed > 0 ? 1.35 : 1;

    this.stats = {
      ...base,
      maxHp,
      atk: Math.round(base.atk * this.buffs.atkMult * (elemBonus.atkMult || 1) * tempAtkMult),
      moveSpeed: Math.round(base.moveSpeed * this.buffs.moveSpeedMult * elemBonus.moveSpeedMult * tempSpdMult),
      critRate: Math.min(0.9, base.critRate + this.buffs.critRate),
      pickupRange: Math.min(210, Math.round(base.pickupRange * this.buffs.pickupMult)),
      reach: Math.round(base.reach * this.buffs.reachMult),
      attackInterval: Math.max(0.65, (base.weaponType.attackInterval * 2.3) / (1 + totalAspd)),
      elemOrbMult: this.buffs.elemOrbMult || 1,
      bossDmgMult: this.buffs.bossDmgMult || 1,
      counterNovaLv: this.buffs.counterNovaLv || 0,
      killLeechLv: this.buffs.killLeechLv || 0,
    };
    const totalDashReduce = Math.min(0.6, (base.dashCdReduce || 0) + (this.buffs.dashCdReduce || 0));
    this.dashCooldownMax = Math.max(1.2, Number((3.2 * (1 - totalDashReduce)).toFixed(2)));

    if (this.hp !== undefined && maxHp > prevMax) {
      this.hp += maxHp - prevMax;
    }
  }

  applyTempBuff(type, duration = 12) {
    if (!(type in this.tempBuffs)) return;
    this.tempBuffs[type] = Math.max(this.tempBuffs[type] || 0, duration);
    this.recalcStats();
  }

  addExp(amount) {
    const gained = Math.max(1, Math.round(amount * (1 + (this.stats.expBonus || 0))));
    this.exp += gained;
    let leveledUp = false;
    while (this.exp >= this.nextExp) {
      this.exp -= this.nextExp;
      this.level += 1;
      this.nextExp = Math.round(24 * Math.pow(1.26, this.level - 1) + this.level * 6);
      leveledUp = true;
    }
    return leveledUp;
  }

  takeDamage(rawDmg) {
    if (this.invulnTimer > 0) return { hit: false, dodged: false, dmg: 0 };
    if (Math.random() < this.stats.dodge) {
      this.invulnTimer = 0.25;
      return { hit: false, dodged: true, dmg: 0 };
    }
    const dmg = Math.max(1, Math.round(rawDmg - this.stats.def * 0.45));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.55;
    this.hurtAnim = 1;
    if ((this.buffs.counterNovaLv || 0) > 0) {
      this._pendingCounterNova = true;
    }
    sound.playPlayerHurt();
    return { hit: true, dodged: false, dmg };
  }

  triggerDash(moveVec) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    const mag = Math.hypot(moveVec?.x || 0, moveVec?.y || 0);
    const dx = mag > 0.05 ? moveVec.x / mag : this.facing;
    const dy = mag > 0.05 ? moveVec.y / mag : 0;
    if (Math.abs(dx) > 0.05) this.facing = dx > 0 ? 1 : -1;
    const dashSpeed = Math.max(420, this.stats.moveSpeed * 3.1);
    this.dashVx = dx * dashSpeed;
    this.dashVy = dy * dashSpeed;
    this.dashTimer = 0.18;
    this.dashCooldown = this.dashCooldownMax;
    this.invulnTimer = Math.max(this.invulnTimer, 0.26);
    this.justDodgeWindow = 0.24;
    this.justDodgeUsed = false;
    this._pendingDashShock = true;
    sound.playSlash("dagger");
    return true;
  }

  tryJustDodge(enemyMgr = null) {
    if (this.justDodgeWindow <= 0 || this.justDodgeUsed) return false;
    this.justDodgeUsed = true;
    this.justDodgeWindow = 0;
    this.justDodgeCount += 1;
    this.dashCooldown = Math.max(0, Number((this.dashCooldown * 0.6).toFixed(2)));
    this.applyTempBuff("atk", 4);
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    const clearR = 115;
    enemyMgr?.clearEnemyProjectilesInRadius?.(this.x, this.y, clearR);
    this.effects.push({ type: "ring", x: this.x, y: this.y, radius: clearR, life: 0.3, maxLife: 0.3, color: "#72efdd" });
    sound.playElement("thunder");
    enemyMgr?.addFloatingText?.(this.x, this.y - 34, "⚡ JUST DODGE! ATK+35%", "#72efdd");
    return true;
  }

  updateFullSetPassives(dt, enemies, enemyMgr) {
    const fullList = this.stats.fullSetBonuses || [];
    const killDelta = enemyMgr ? Math.max(0, (enemyMgr.kills || 0) - this._lastSeenKills) : 0;
    if (enemyMgr && fullList.length > 0) {
      for (const { series, bonus } of fullList) {
        const sid = series.id;
        if (bonus.kind === "regen") {
          const t = (this._setTimers.get(sid) ?? bonus.interval) - dt;
          if (t <= 0) {
            this._setTimers.set(sid, bonus.interval);
            if (this.hp < this.stats.maxHp) {
              const heal = Math.max(1, Math.round(this.stats.maxHp * (bonus.healPct || 0.05)));
              this.hp = Math.min(this.stats.maxHp, this.hp + heal);
              enemyMgr.addFloatingText(this.x, this.y - 28, `${bonus.icon} +${heal}`, "#6ee7b7");
            }
            if (bonus.knockback) {
              const r = bonus.radius || 120;
              this.effects.push({ type: "ring", x: this.x, y: this.y, radius: r, life: 0.3, maxLife: 0.3, color: bonus.color || "#fef08a" });
              for (const e of enemies) {
                if (e.dead) continue;
                const dx = e.x - this.x;
                const dy = e.y - this.y;
                const d = Math.hypot(dx, dy);
                if (d > 0 && d <= r + e.radius) {
                  e.vx += (dx / d) * bonus.knockback;
                  e.vy += (dy / d) * bonus.knockback;
                }
              }
            }
          } else {
            this._setTimers.set(sid, t);
          }
        } else if (bonus.kind === "barrier_wave") {
          const t = (this._setTimers.get(sid) ?? bonus.interval) - dt;
          if (t <= 0) {
            this._setTimers.set(sid, bonus.interval);
            const r = bonus.radius || 140;
            const dmg = Math.max(1, Math.round(this.stats.atk * (bonus.atkMult || 1.0)));
            const cleared = enemyMgr.clearEnemyProjectilesInRadius(this.x, this.y, r);
            this.effects.push({ type: "ring", x: this.x, y: this.y, radius: r, life: 0.34, maxLife: 0.34, color: bonus.color || "#fde047" });
            if (cleared > 0) {
              enemyMgr.addFloatingText(this.x, this.y - 28, `${bonus.icon} 結界×${cleared}`, "#fde047");
            }
            for (const e of enemies) {
              if (e.dead) continue;
              const dx = e.x - this.x;
              const dy = e.y - this.y;
              const d = Math.hypot(dx, dy);
              if (d <= r + e.radius) {
                enemyMgr.damageEnemy(e, dmg, false, (dx / (d || 1)) * 110, (dy / (d || 1)) * 110, bonus.color || "#fde047", "set_bonus");
              }
            }
          } else {
            this._setTimers.set(sid, t);
          }
        } else if (bonus.kind === "homing_shot") {
          const t = (this._setTimers.get(sid) ?? bonus.interval) - dt;
          if (t <= 0) {
            let target = null;
            let bestD = 360;
            for (const e of enemies) {
              if (e.dead) continue;
              const d = Math.hypot(e.x - this.x, e.y - this.y);
              if (d < bestD) {
                bestD = d;
                target = e;
              }
            }
            if (target) {
              this._setTimers.set(sid, bonus.interval);
              const ang = Math.atan2(target.y - this.y, target.x - this.x);
              this._setProjectiles.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(ang) * 280,
                vy: Math.sin(ang) * 280,
                radius: 7,
                dmg: Math.max(1, Math.round(this.stats.atk * (bonus.atkMult || 1.1))),
                color: bonus.color || "#c084fc",
                life: 2.0,
              });
            } else {
              this._setTimers.set(sid, 0.35);
            }
          } else {
            this._setTimers.set(sid, t);
          }
        } else if (bonus.kind === "dash_shock") {
          if (this._pendingDashShock) {
            const r = bonus.radius || 120;
            const dmg = Math.max(1, Math.round(this.stats.atk * (bonus.atkMult || 1.25)));
            this.effects.push({ type: "ring", x: this.x, y: this.y, radius: r, life: 0.28, maxLife: 0.28, color: bonus.color || "#22d3ee" });
            for (const e of enemies) {
              if (e.dead) continue;
              const dx = e.x - this.x;
              const dy = e.y - this.y;
              const d = Math.hypot(dx, dy);
              if (d <= r + e.radius) {
                enemyMgr.damageEnemy(e, dmg, true, (dx / (d || 1)) * 120, (dy / (d || 1)) * 120, bonus.color || "#22d3ee", "set_bonus");
              }
            }
          }
        } else if (bonus.kind === "kill_heal") {
          if (killDelta > 0 && this.hp < this.stats.maxHp) {
            let healedTotal = 0;
            for (let k = 0; k < killDelta; k++) {
              if (Math.random() < (bonus.chance || 0.22)) {
                healedTotal += Math.max(1, Math.round(this.stats.maxHp * (bonus.healPct || 0.03)));
              }
            }
            if (healedTotal > 0) {
              this.hp = Math.min(this.stats.maxHp, this.hp + healedTotal);
              enemyMgr.addFloatingText(this.x, this.y - 24, `${bonus.icon} +${healedTotal}`, "#6ee7b7");
            }
          }
        } else if (bonus.kind === "magnet_pulse") {
          const t = (this._setTimers.get(sid) ?? bonus.interval) - dt;
          if (t <= 0) {
            this._setTimers.set(sid, bonus.interval);
            const r = bonus.radius || 280;
            let pulled = 0;
            for (const g of enemyMgr.gems) {
              if (!g.magnetized && Math.hypot(g.x - this.x, g.y - this.y) <= r) {
                g.magnetized = true;
                pulled += 1;
              }
            }
            for (const o of enemyMgr.elementOrbs) {
              if (!o.magnetized && Math.hypot(o.x - this.x, o.y - this.y) <= r) {
                o.magnetized = true;
                pulled += 1;
              }
            }
            if (pulled > 0) {
              this.effects.push({ type: "ring", x: this.x, y: this.y, radius: Math.min(160, r * 0.55), life: 0.35, maxLife: 0.35, color: bonus.color || "#72efdd" });
            }
          } else {
            this._setTimers.set(sid, t);
          }
        } else if (bonus.kind === "aura_pulse") {
          const t = (this._setTimers.get(sid) ?? bonus.interval) - dt;
          if (t <= 0) {
            this._setTimers.set(sid, bonus.interval);
            const r = bonus.radius || 135;
            const dmg = Math.max(1, Math.round(this.stats.atk * (bonus.atkMult || 1.0)));
            this.effects.push({ type: "ring", x: this.x, y: this.y, radius: r, life: 0.32, maxLife: 0.32, color: bonus.color || "#f472b6" });
            if (bonus.healPct && this.hp < this.stats.maxHp) {
              const heal = Math.max(1, Math.round(this.stats.maxHp * bonus.healPct));
              this.hp = Math.min(this.stats.maxHp, this.hp + heal);
            }
            for (const e of enemies) {
              if (e.dead) continue;
              const dx = e.x - this.x;
              const dy = e.y - this.y;
              const d = Math.hypot(dx, dy);
              if (d <= r + e.radius) {
                if (bonus.slow) {
                  e.slowTimer = Math.max(e.slowTimer || 0, 2.0);
                  e.slowPower = Math.max(e.slowPower || 0, 0.35);
                }
                if (bonus.stun && !e.isBoss) {
                  e.stunTimer = Math.max(e.stunTimer || 0, bonus.stun);
                }
                enemyMgr.damageEnemy(e, dmg, false, (dx / (d || 1)) * 90, (dy / (d || 1)) * 90, bonus.color || "#f472b6", "set_bonus");
              }
            }
          } else {
            this._setTimers.set(sid, t);
          }
        }
      }
    }
    // レベルアップ強化：撃破時HP微回復
    const leechLv = this.buffs.killLeechLv || 0;
    if (enemyMgr && leechLv > 0 && killDelta > 0 && this.hp < this.stats.maxHp) {
      const chance = Math.min(0.35, 0.07 + (leechLv - 1) * 0.05);
      const pct = 0.015 + (leechLv - 1) * 0.005;
      let healedTotal = 0;
      for (let k = 0; k < killDelta; k++) {
        if (Math.random() < chance) {
          healedTotal += Math.max(1, Math.round(this.stats.maxHp * pct));
        }
      }
      if (healedTotal > 0) {
        this.hp = Math.min(this.stats.maxHp, this.hp + healedTotal);
        enemyMgr.addFloatingText(this.x, this.y - 26, `🩸 +${healedTotal}`, "#6ee7b7");
      }
    }

    // レベルアップ強化：被弾時反撃ノヴァ
    if (this._pendingCounterNova && enemyMgr) {
      this._pendingCounterNova = false;
      const lv = this.buffs.counterNovaLv || 1;
      const r = 145 + (lv - 1) * 20;
      const dmg = Math.max(1, Math.round(this.stats.atk * (1.8 + (lv - 1) * 0.7)));
      enemyMgr.clearEnemyProjectilesInRadius(this.x, this.y, r);
      this.effects.push({ type: "ring", x: this.x, y: this.y, radius: r, life: 0.36, maxLife: 0.36, color: "#fb7185" });
      sound.playMagicBoom();
      enemyMgr.addFloatingText(this.x, this.y - 34, "💥 反撃ノヴァ!", "#fda4af");
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d <= r + e.radius) {
          enemyMgr.damageEnemy(e, dmg, true, (dx / (d || 1)) * 210, (dy / (d || 1)) * 210, "#fb7185", "counter_nova");
        }
      }
    }

    this._pendingDashShock = false;
    this._lastSeenKills = enemyMgr?.kills || 0;

    // 使い魔追尾弾の更新
    for (let i = this._setProjectiles.length - 1; i >= 0; i--) {
      const p = this._setProjectiles[i];
      p.life -= dt;
      let nearest = null;
      let bestD = 360;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestD) {
          bestD = d;
          nearest = e;
        }
      }
      if (nearest) {
        const ang = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        const spd = 290;
        p.vx += (Math.cos(ang) * spd - p.vx) * Math.min(1, dt * 8);
        p.vy += (Math.sin(ang) * spd - p.vy) * Math.min(1, dt * 8);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let hit = false;
      for (const e of enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius) {
          enemyMgr?.damageEnemy(e, p.dmg, false, 0, 0, p.color, "set_bonus");
          this.effects.push({ type: "boom", x: p.x, y: p.y, radius: 26, life: 0.18, maxLife: 0.18, color: p.color });
          hit = true;
          break;
        }
      }
      if (hit || p.life <= 0) {
        this._setProjectiles.splice(i, 1);
      }
    }
  }

  update(dt, moveVec, enemies, onHitEnemy, onScreenShake, enemyMgr = null) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.justDodgeWindow > 0) this.justDodgeWindow = Math.max(0, this.justDodgeWindow - dt);
    if (this.hurtAnim > 0) this.hurtAnim = Math.max(0, this.hurtAnim - dt * 2.8);
    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.dashCooldown === 0) {
        this.dashReadyFlash = 0.32;
      }
    }
    if (this.dashReadyFlash > 0) {
      this.dashReadyFlash = Math.max(0, this.dashReadyFlash - dt);
    }
    if (this.attackAnim > 0) this.attackAnim = Math.max(0, this.attackAnim - dt * 4.5);

    // 魔法陣の一時バフ残り時間更新
    let buffExpired = false;
    for (const k of ["atk", "aspd", "speed"]) {
      if (this.tempBuffs[k] > 0) {
        this.tempBuffs[k] = Math.max(0, this.tempBuffs[k] - dt);
        if (this.tempBuffs[k] === 0) buffExpired = true;
      }
    }
    if (buffExpired) this.recalcStats();

    // ダッシュ残像更新
    for (let i = this.dashTrail.length - 1; i >= 0; i--) {
      this.dashTrail[i].life -= dt;
      if (this.dashTrail[i].life <= 0) this.dashTrail.splice(i, 1);
    }

    // 移動（ダッシュ中は無敵高速ステップ）
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.x += this.dashVx * dt;
      this.y += this.dashVy * dt;
      this.isMoving = true;
      this.dashTrail.push({ x: this.x, y: this.y, facing: this.facing, life: 0.18, maxLife: 0.18 });
    } else {
      const mag = Math.hypot(moveVec.x, moveVec.y);
      if (mag > 0.05) {
        const nx = moveVec.x / Math.max(1, mag);
        const ny = moveVec.y / Math.max(1, mag);
        this.x += nx * this.stats.moveSpeed * dt;
        this.y += ny * this.stats.moveSpeed * dt;
        if (Math.abs(nx) > 0.05) this.facing = nx > 0 ? 1 : -1;
        this.isMoving = true;
      } else {
        this.isMoving = false;
      }
    }

    // 自動攻撃タイマー
    this.attackCooldown -= dt;
    if (this.attackCooldown <= 0) {
      const attacked = this.performAutoAttack(enemies, onHitEnemy, onScreenShake, enemyMgr);
      this.attackCooldown = attacked ? this.stats.attackInterval : 0.12;
    }

    // フルセット固有パッシブ更新
    this.updateFullSetPassives(dt, enemies, enemyMgr);

    // エフェクト更新
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.life -= dt;
      if (ef.life <= 0) this.effects.splice(i, 1);
    }

    // 魔法弾・投擲クナイ・桜斬撃波更新
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.traveled += Math.hypot(p.vx * dt, p.vy * dt);
      if (p.rot !== undefined) p.rot += dt * (p.kind === "kunai" ? 22 : 0);

      if (p.kind === "kunai" || p.kind === "sakura_wave") {
        // 貫通弾処理
        if (!p.hitSet) p.hitSet = new Set();
        for (const e of enemies) {
          if (e.dead || p.hitSet.has(e)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= e.radius + p.radius) {
            p.hitSet.add(e);
            const isCrit = Math.random() < this.stats.critRate;
            const critMult = p.critMult || 1.8;
            const dmg = Math.round(p.dmg * (isCrit ? critMult : 1));
            const ang = Math.atan2(p.vy, p.vx);
            onHitEnemy(e, dmg, isCrit, Math.cos(ang) * p.knockback, Math.sin(ang) * p.knockback);
            if (p.maxPierce && p.hitSet.size >= p.maxPierce) {
              p.traveled = p.maxDist;
              break;
            }
          }
        }
        if (p.traveled >= p.maxDist) {
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let exploded = false;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= e.radius + p.radius) {
          exploded = true;
          break;
        }
      }
      if (exploded || p.traveled >= p.maxDist) {
        // 着弾小範囲爆発
        sound.playMagicBoom();
        if (enemyMgr?.damageFieldPropsInRadius) {
          enemyMgr.damageFieldPropsInRadius(p.x, p.y, p.splashRadius);
        }
        this.effects.push({
          type: "boom",
          x: p.x,
          y: p.y,
          radius: p.splashRadius,
          life: 0.24,
          maxLife: 0.24,
          color: p.color,
        });
        for (const e of enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= p.splashRadius + e.radius) {
            const isCrit = Math.random() < this.stats.critRate;
            const dmg = Math.round(p.dmg * (isCrit ? 1.8 : 1));
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            onHitEnemy(e, dmg, isCrit, Math.cos(ang) * p.knockback, Math.sin(ang) * p.knockback);
          }
        }
        // お祓い大幣：着弾時の敵弾浄化消去＆浄化ダメージ
        if (p.purify && enemyMgr && typeof enemyMgr.clearEnemyProjectilesInRadius === "function") {
          const cleared = enemyMgr.clearEnemyProjectilesInRadius(p.x, p.y, p.splashRadius * 1.35);
          if (cleared > 0) {
            this.effects.push({
              type: "ring",
              x: p.x,
              y: p.y,
              radius: 115,
              life: 0.28,
              maxLife: 0.28,
              color: "#fef08a",
            });
            const purifyDmg = Math.round(this.stats.atk * 0.5 * cleared);
            enemyMgr.addFloatingText(p.x, p.y - 18, `浄化×${cleared}`, "#fef08a");
            for (const e of enemies) {
              if (e.dead) continue;
              if (Math.hypot(e.x - p.x, e.y - p.y) <= 115 + e.radius) {
                onHitEnemy(e, purifyDmg, false, 0, 0);
              }
            }
          }
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  performAutoAttack(enemies, onHitEnemy, onScreenShake, enemyMgr = null) {
    const wt = this.stats.weaponType;
    const reach = this.stats.reach;
    const weaponId = this.equippedItems.weapon?.spriteId || null;

    // 索敵（最寄りの敵を探す）
    let nearest = null;
    let nearestDist = Infinity;
    let secondNearest = null;
    let secondDist = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < nearestDist) {
        secondNearest = nearest;
        secondDist = nearestDist;
        nearestDist = d;
        nearest = e;
      } else if (d < secondDist) {
        secondDist = d;
        secondNearest = e;
      }
    }

    // 近くに敵が1体もいない場合は、リーチ内の破壊可能オブジェクトがあれば攻撃する
    const triggerRange = Math.max(reach * 1.45, 160);
    let targetObj = nearest && nearestDist <= triggerRange ? nearest : null;
    if (!targetObj && enemyMgr?.fieldProps?.length > 0) {
      let bestProp = null;
      let bestPd = reach + 24;
      for (const prop of enemyMgr.fieldProps) {
        const pd = Math.hypot(prop.x - this.x, prop.y - this.y);
        if (pd < bestPd) {
          bestPd = pd;
          bestProp = prop;
        }
      }
      targetObj = bestProp;
    }
    if (!targetObj) return false;

    const aimAngle = Math.atan2(targetObj.y - this.y, targetObj.x - this.x);
    this.attackDir = aimAngle;
    this.attackAnim = 1;
    this.swingSign *= -1;
    sound.playSlash(wt.attackType);

    // 攻撃発動時の属性効果（かまいたち・爆炎竜巻・疾風雷鳴など）
    if (this.elementSys) {
      this.elementSys.onPlayerAttack(this, aimAngle);
    }

    const elemTint = this.elementSys?.getWeaponTint();

    // 1. 忍び苦無・クナイ：3連貫通クナイ投擲
    if (weaponId === "kunai") {
      const speed = 440;
      const spreads = [-0.22, 0, 0.22];
      for (const sp of spreads) {
        const ang = aimAngle + sp;
        this.projectiles.push({
          kind: "kunai",
          x: this.x + Math.cos(ang) * 14,
          y: this.y + Math.sin(ang) * 14,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: 7,
          traveled: 0,
          maxDist: Math.max(reach * 1.35, 220),
          dmg: Math.round(this.stats.atk * 0.68),
          knockback: wt.knockback * 0.7,
          maxPierce: 4,
          color: elemTint?.color || "#cbd5e1",
          rot: ang,
        });
      }
      return true;
    }

    // 2. 魔法杖（通常 / マジカルハートステッキ / お祓い大幣）
    if (wt.attackType === "staff") {
      const speed = 360;
      const wPal = this.equippedItems.weapon?.palette;
      const isHeartScepter = weaponId === "heart_scepter";
      const isOnusa = weaponId === "onusa_wand";
      const color = isHeartScepter
        ? "#f472b6"
        : isOnusa
          ? "#fde047"
          : elemTint?.color || wPal?.["1"] || "#f472b6";
      const splashMult = isHeartScepter ? 1.25 : 1.0;

      // お祓い大幣：発射時にもプレイヤー周囲の敵弾を浄化
      if (isOnusa && enemyMgr && typeof enemyMgr.clearEnemyProjectilesInRadius === "function") {
        const cleared = enemyMgr.clearEnemyProjectilesInRadius(this.x, this.y, 95);
        this.effects.push({
          type: "ring",
          x: this.x,
          y: this.y,
          radius: 95,
          life: 0.22,
          maxLife: 0.22,
          color: "#fef08a",
        });
        if (cleared > 0) {
          const purifyDmg = Math.round(this.stats.atk * 0.5 * cleared);
          enemyMgr.addFloatingText(this.x, this.y - 24, `浄化×${cleared}`, "#fef08a");
          for (const e of enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - this.x, e.y - this.y) <= 115 + e.radius) {
              onHitEnemy(e, purifyDmg, false, 0, 0);
            }
          }
        }
      }

      const fireAngles = isHeartScepter
        ? [
            aimAngle,
            secondNearest ? Math.atan2(secondNearest.y - this.y, secondNearest.x - this.x) : aimAngle + 0.16,
          ]
        : [aimAngle];
      if (isHeartScepter && !secondNearest) {
        fireAngles[0] = aimAngle - 0.12;
        fireAngles[1] = aimAngle + 0.12;
      }

      for (const ang of fireAngles) {
        this.projectiles.push({
          kind: isHeartScepter ? "heart_orb" : "orb",
          x: this.x + Math.cos(ang) * 16,
          y: this.y + Math.sin(ang) * 16,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: isHeartScepter ? 10 : 9,
          traveled: 0,
          maxDist: reach,
          dmg: this.stats.atk,
          knockback: wt.knockback,
          splashRadius: Math.round((wt.splashRadius || 50) * this.buffs.reachMult * splashMult),
          color,
          purify: isOnusa,
        });
      }
      return true;
    }

    // 3. 青龍偃月刀：周囲360°の大回転斬り
    if (weaponId === "dragon_guandao") {
      const spinRadius = Math.round(reach * 0.82);
      if (enemyMgr?.damageFieldPropsInRadius) {
        enemyMgr.damageFieldPropsInRadius(this.x, this.y, spinRadius);
      }
      this.effects.push({
        type: "slash",
        weaponType: "greatsword",
        x: this.x,
        y: this.y,
        angle: aimAngle,
        reach: spinRadius,
        halfArc: Math.PI,
        swingSign: this.swingSign,
        life: 0.24,
        maxLife: 0.24,
        color: "#2dd4bf",
        elemGlow: "#99f6e4",
      });
      if (onScreenShake) onScreenShake(2.8);
      let hitAny = false;
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        if (Math.hypot(dx, dy) <= spinRadius + e.radius) {
          hitAny = true;
          const isCrit = Math.random() < this.stats.critRate;
          const dmg = Math.round(this.stats.atk * (isCrit ? 1.8 : 1) * (0.94 + Math.random() * 0.12));
          const kbAng = Math.atan2(dy, dx);
          onHitEnemy(e, dmg, isCrit, Math.cos(kbAng) * wt.knockback * 1.15, Math.sin(kbAng) * wt.knockback * 1.15);
        }
      }
      if (hitAny) sound.playHit(false);
      return true;
    }

    // 近接武器（短剣・片手剣・大剣・槍）
    const isParasol = weaponId === "parasol_lance";
    const isAngelRapier = weaponId === "angel_rapier";
    const isSakuraKatana = weaponId === "sakura_katana";
    const isHeartDagger = weaponId === "heart_dagger";
    const isCandyHammer = weaponId === "candy_hammer";
    const isDevilScythe = weaponId === "devil_scythe";

    const halfArcRad = ((wt.arcAngle || 90) * Math.PI) / 360;
    const isSpear = wt.attackType === "spear";
    const spearHalfWidth = isAngelRapier ? 26 : 22;
    const kbMult = isParasol ? 1.6 : 1.0;

    if (enemyMgr?.damageFieldPropsInRadius) {
      enemyMgr.damageFieldPropsInRadius(this.x, this.y, reach + 14, aimAngle, Math.max(halfArcRad, 0.45));
    }

    // フリルパラソルランス：前方の敵弾を弾き消す優雅な風
    if (isParasol && enemyMgr && typeof enemyMgr.clearEnemyProjectilesInRadius === "function") {
      const guardRadius = Math.round(reach * 0.85);
      const cleared = enemyMgr.clearEnemyProjectilesInRadius(this.x, this.y, guardRadius, aimAngle, (75 * Math.PI) / 180);
      this.effects.push({
        type: "slash",
        weaponType: "sword",
        x: this.x,
        y: this.y,
        angle: aimAngle,
        reach: guardRadius,
        halfArc: (75 * Math.PI) / 180,
        swingSign: 1,
        life: 0.2,
        maxLife: 0.2,
        color: "#f9a8d4",
        elemGlow: "#fbcfe8",
      });
      if (cleared > 0) {
        enemyMgr.addFloatingText(this.x, this.y - 26, `反射×${cleared}`, "#fbcfe8");
      }
    }

    // 妖刀・桜吹雪：前方へ貫通する桜の斬撃波を追加発射
    if (isSakuraKatana) {
      this.projectiles.push({
        kind: "sakura_wave",
        x: this.x + Math.cos(aimAngle) * 18,
        y: this.y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * 340,
        vy: Math.sin(aimAngle) * 340,
        radius: 14,
        traveled: 0,
        maxDist: Math.round(reach * 1.9),
        dmg: Math.round(this.stats.atk * 0.55),
        knockback: wt.knockback * 0.6,
        critMult: 2.2,
        color: "#f9a8d4",
        rot: aimAngle,
      });
    }

    // エフェクト描画データ
    if (isAngelRapier) {
      for (const offsetAng of [-0.14, 0, 0.14]) {
        this.effects.push({
          type: "thrust",
          weaponType: "spear",
          x: this.x,
          y: this.y,
          angle: aimAngle + offsetAng,
          reach,
          halfArc: halfArcRad,
          swingSign: 1,
          life: 0.18,
          maxLife: 0.18,
          color: "#e0f2fe",
          elemGlow: "#fde047",
        });
      }
    } else {
      this.effects.push({
        type: isSpear ? "thrust" : "slash",
        weaponType: wt.attackType,
        x: this.x,
        y: this.y,
        angle: aimAngle,
        reach,
        halfArc: halfArcRad,
        swingSign: this.swingSign,
        life: wt.attackType === "greatsword" ? 0.24 : 0.16,
        maxLife: wt.attackType === "greatsword" ? 0.24 : 0.16,
        color: isDevilScythe
          ? "#dc2626"
          : isSakuraKatana
            ? "#fbcfe8"
            : isCandyHammer
              ? "#f9a8d4"
              : elemTint?.color || this.equippedItems.weapon?.palette?.["1"] || "#ffffff",
        elemGlow: isDevilScythe ? "#fb7185" : elemTint?.glow || null,
      });
    }

    if (wt.attackType === "greatsword" && onScreenShake) {
      onScreenShake(3.5);
    }

    let hitAny = false;
    let totalScytheDmg = 0;
    const hitCount = isAngelRapier ? 3 : 1;
    const scytheBonusMult = isDevilScythe && this.hp < this.stats.maxHp ? 1.3 : 1.0;
    const dmgScale = (isAngelRapier ? 0.45 : 1.0) * scytheBonusMult;
    const critMult = isSakuraKatana ? 2.2 : 1.8;

    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + e.radius) continue;

      let inHitbox = false;
      if (isSpear) {
        const forward = dx * Math.cos(aimAngle) + dy * Math.sin(aimAngle);
        const side = Math.abs(-dx * Math.sin(aimAngle) + dy * Math.cos(aimAngle));
        if (forward >= -6 && forward <= reach + e.radius && side <= spearHalfWidth + e.radius * 0.7) {
          inHitbox = true;
        }
      } else {
        const ang = Math.atan2(dy, dx);
        let diff = ang - aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= halfArcRad + 0.18 || dist < 24) {
          inHitbox = true;
        }
      }

      if (inHitbox) {
        hitAny = true;
        const kbAng = Math.atan2(dy, dx);
        for (let h = 0; h < hitCount; h++) {
          if (e.dead) break;
          const isCrit = Math.random() < this.stats.critRate;
          const dmg = Math.max(1, Math.round(this.stats.atk * dmgScale * (isCrit ? critMult : 1) * (0.94 + Math.random() * 0.12)));
          onHitEnemy(e, dmg, isCrit, Math.cos(kbAng) * wt.knockback * kbMult, Math.sin(kbAng) * wt.knockback * kbMult);
          totalScytheDmg += dmg;

          // ハートダガー：クリティカル時にHP小回復＋周囲ハート衝撃波
          if (isHeartDagger && isCrit) {
            const heal = Math.max(2, Math.round(this.stats.maxHp * 0.02));
            this.hp = Math.min(this.stats.maxHp, this.hp + heal);
            if (enemyMgr) enemyMgr.addFloatingText(this.x, this.y - 26, `+${heal} HP`, "#f472b6");
            this.effects.push({
              type: "boom",
              x: e.x,
              y: e.y,
              radius: 62,
              life: 0.22,
              maxLife: 0.22,
              color: "#f472b6",
            });
            const waveDmg = Math.max(1, Math.round(this.stats.atk * 0.65));
            for (const other of enemies) {
              if (other === e || other.dead) continue;
              if (Math.hypot(other.x - e.x, other.y - e.y) <= 62 + other.radius) {
                onHitEnemy(other, waveDmg, false, 0, 0);
              }
            }
          }
        }

        // キャンディポップハンマー：40%確率でスタン付与（ボスは半減）
        if (isCandyHammer && !e.dead && Math.random() < 0.4) {
          const dur = e.isBoss ? 0.55 : 1.1;
          e.stunTimer = Math.max(e.stunTimer || 0, dur);
          this.effects.push({
            type: "ring",
            x: e.x,
            y: e.y,
            radius: e.radius + 12,
            life: 0.2,
            maxLife: 0.2,
            color: "#fde047",
          });
        }
      }
    }

    // デビルサイズ：合計与ダメージの6%分HP吸収（1攻撃で最大HPの5%上限・HP満タン未満時のみ）
    if (isDevilScythe && totalScytheDmg > 0 && this.hp < this.stats.maxHp) {
      const cap = Math.max(1, Math.ceil(this.stats.maxHp * 0.05));
      const drain = Math.min(cap, Math.max(1, Math.round(totalScytheDmg * 0.06)));
      this.hp = Math.min(this.stats.maxHp, this.hp + drain);
      if (enemyMgr) enemyMgr.addFloatingText(this.x, this.y - 26, `+${drain} HP`, "#fb7185");
    }

    if (hitAny) sound.playHit(false);
    return true;
  }

  draw(ctx, scale = 2, opts = {}) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 0. 攻撃リーチ円（ON時のみ薄く表示）
    if (opts.showReachCircle !== false && this.stats.reach > 0) {
      const tint = this.elementSys?.getWeaponTint()?.color || "#ffe0f0";
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.stats.reach, 0, Math.PI * 2);
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = tint;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.restore();
    }

    // 0.2 魔法陣バフオーラ（発動中のみ薄く回転表示）
    const activeBuffColors = [];
    if (this.tempBuffs.atk > 0) activeBuffColors.push("#fb7185");
    if (this.tempBuffs.aspd > 0) activeBuffColors.push("#fde047");
    if (this.tempBuffs.speed > 0) activeBuffColors.push("#38bdf8");
    if (activeBuffColors.length > 0) {
      activeBuffColors.forEach((color, idx) => {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.animTime * (2.2 + idx * 0.7) * (idx % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, (24 + idx * 6) * (scale * 0.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    // 1. 斬撃・突き・爆発エフェクト（キャラの後ろ〜上）
    for (const ef of this.effects) {
      const t = ef.life / ef.maxLife;
      ctx.save();
      if (ef.type === "slash") {
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle);
        ctx.globalAlpha = t * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, ef.reach, -ef.halfArc, ef.halfArc);
        ctx.closePath();
        const grad = ctx.createRadialGradient(0, 0, ef.reach * 0.25, 0, 0, ef.reach);
        grad.addColorStop(0, "rgba(255, 255, 255, 0)");
        grad.addColorStop(
          0.65,
          ef.elemGlow
            ? ef.color
            : ef.weaponType === "greatsword"
              ? "rgba(255, 214, 102, 0.55)"
              : "rgba(255, 196, 224, 0.5)"
        );
        grad.addColorStop(1, ef.elemGlow || "rgba(255, 255, 255, 0.95)");
        ctx.fillStyle = grad;
        ctx.fill();

        // 外縁のシャープな弧ライン
        ctx.strokeStyle = ef.elemGlow ? ef.color : "#ffffff";
        ctx.lineWidth = ef.weaponType === "greatsword" ? 5 : 3;
        ctx.beginPath();
        ctx.arc(0, 0, ef.reach - 2, -ef.halfArc, ef.halfArc);
        ctx.stroke();
      } else if (ef.type === "thrust") {
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle);
        ctx.globalAlpha = t * 0.92;
        ctx.fillStyle = ef.elemGlow ? ef.color : "#ffffff";
        ctx.beginPath();
        ctx.moveTo(12, -7 * t);
        ctx.lineTo(ef.reach, 0);
        ctx.lineTo(12, 7 * t);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ef.elemGlow || "#72efdd";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (ef.type === "boom") {
        const progress = 1 - t;
        ctx.translate(ef.x, ef.y);
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = ef.color;
        ctx.beginPath();
        ctx.arc(0, 0, ef.radius * (0.45 + progress * 0.65), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (ef.type === "ring") {
        const progress = 1 - t;
        ctx.translate(ef.x, ef.y);
        ctx.globalAlpha = t * 0.9;
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 4 * t + 1;
        ctx.beginPath();
        ctx.arc(0, 0, ef.radius * (0.35 + progress * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 魔法弾・投擲クナイ・桜斬撃波
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.kind === "kunai") {
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-10, -2, 8, 4);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-9, -1.5, 6, 3);
        ctx.fillStyle = p.color || "#cbd5e1";
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-2, -5);
        ctx.lineTo(-2, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (p.kind === "sakura_wave") {
        ctx.rotate(p.rot || 0);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(-6, 0, 16, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-4, 0, 16, -0.85, 0.85);
        ctx.stroke();
      } else if (p.kind === "heart_orb") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(-3, -2, 6, 0, Math.PI * 2);
        ctx.arc(3, -2, 6, 0, Math.PI * 2);
        ctx.moveTo(-8.5, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(8.5, 0);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-4, -5, 2, 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-2, -2, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2.5 フルセット使い魔追尾弾描画
    for (const sp of this._setProjectiles) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-2, -2, sp.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. 足元の影
    ctx.fillStyle = "rgba(18, 12, 28, 0.34)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 19 * scale, 11 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3.2 回避クールダウン（CD）リング（クールダウン中・完了フラッシュ時のみ表示）
    if (this.dashCooldown > 0 || this.dashReadyFlash > 0) {
      ctx.save();
      ctx.translate(this.x, this.y + 19 * scale);
      ctx.scale(1, 0.42);
      if (this.dashCooldown > 0) {
        const progress = Math.max(0, Math.min(1, 1 - this.dashCooldown / this.dashCooldownMax));
        ctx.beginPath();
        ctx.arc(0, 0, 15 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(15, 10, 28, 0.48)";
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 15 * scale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.strokeStyle = "#72efdd";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      if (this.dashReadyFlash > 0) {
        const t = this.dashReadyFlash / 0.32;
        ctx.beginPath();
        ctx.arc(0, 0, (15 + (1 - t) * 7) * scale, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(114, 239, 221, ${(t * 0.85).toFixed(2)})`;
        ctx.lineWidth = 3 * t + 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3.5 回避ステップ残像（ctx.filter 非使用・オフスクリーン canvas で軽量ティント）
    if (this.dashTrail.length > 0) {
      const trailFrame = this.spriteCache.getFrame("walk", this.animTime);
      const drawW = CHAR_W * scale;
      const drawH = CHAR_H * scale;
      if (!this._trailCanvas || this._trailCanvas.width !== drawW || this._trailCanvas.height !== drawH) {
        this._trailCanvas = document.createElement("canvas");
        this._trailCanvas.width = drawW;
        this._trailCanvas.height = drawH;
        this._trailCtx = this._trailCanvas.getContext("2d");
      }
      const tctx = this._trailCtx;
      tctx.clearRect(0, 0, drawW, drawH);
      tctx.imageSmoothingEnabled = this.spriteCache.usingPng && drawW < trailFrame.width;
      tctx.globalCompositeOperation = "source-over";
      tctx.drawImage(trailFrame, 0, 0, drawW, drawH);
      tctx.globalCompositeOperation = "source-atop";
      tctx.fillStyle = "rgba(114, 239, 221, 0.72)";
      tctx.fillRect(0, 0, drawW, drawH);
      tctx.globalCompositeOperation = "source-over";

      for (const tr of this.dashTrail) {
        ctx.save();
        ctx.globalAlpha = (tr.life / tr.maxLife) * 0.42;
        ctx.translate(Math.round(tr.x), Math.round(tr.y));
        ctx.scale(tr.facing, 1);
        ctx.drawImage(this._trailCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }
    }

    // 4. プレイヤー本体（オフスクリーンキャッシュ済み128x160高精細PNGを描画）
    const isHurt = this.hurtAnim > 0;
    const blinkSkip = !isHurt && this.dashTimer <= 0 && this.invulnTimer > 0 && Math.floor(this.invulnTimer * 22) % 2 === 0;
    if (!blinkSkip) {
      const isAttacking = this.attackAnim > 0;
      const isWindup = this.attackAnim > 0.65;
      const poseState = isHurt
        ? "hurt"
        : isAttacking
          ? isWindup
            ? "attack0"
            : "attack1"
          : this.isMoving
            ? "walk"
            : "idle";
      const frame = this.spriteCache.getFrame(poseState, this.animTime);
      const drawW = CHAR_W * scale;
      const drawH = CHAR_H * scale;

      ctx.save();
      // 攻撃時の踏み込みステップ / 被弾時ののけぞり
      const lungeX = isHurt
        ? -this.facing * Math.sin(this.hurtAnim * Math.PI) * 3.0 * scale
        : isAttacking
          ? this.facing * (isWindup ? -1.5 : Math.sin((this.attackAnim / 0.65) * Math.PI) * 3.5) * scale
          : 0;
      ctx.translate(Math.round(this.x + lungeX), Math.round(this.y));
      // 攻撃時のわずかな踏み込み傾き / 被弾時の後ろ傾き
      const tilt = isHurt
        ? -this.facing * 0.08 * this.hurtAnim
        : isAttacking
          ? this.facing * (isWindup ? -0.06 : 0.1 * (this.attackAnim / 0.65))
          : 0;
      ctx.rotate(tilt);
      ctx.scale(this.facing, 1);
      // 128x160 PNGをバトル表示サイズへ縮小する際は滑らかな縮小補間を有効化して1pxアウトライン崩れを防止
      ctx.imageSmoothingEnabled = this.spriteCache.usingPng && drawW < frame.width;
      ctx.drawImage(frame, -drawW / 2, -drawH / 2, drawW, drawH);

      // 5. 武器レイヤー（キャラの攻撃ポーズ・歩行腕振りと連動）
      ctx.imageSmoothingEnabled = this.spriteCache.usingPng;
      const wSize = 20 * scale;
      ctx.save();
      const walkFrameIdx = Math.floor(this.animTime * WALK_ANIM_FPS) % WALK_FRAME_COUNT;
      const walkPhase = (walkFrameIdx / WALK_FRAME_COUNT) * Math.PI * 2;
      const walkStride = Math.cos(walkPhase);
      const handX = (isAttacking ? (isWindup ? 5.5 : 8.2) : this.isMoving ? 7.0 - walkStride * 0.9 : 7.0) * scale;
      const handY =
        (isAttacking
          ? isWindup
            ? 4.2
            : 6.8
          : this.isMoving
            ? 6.2 + (Math.cos(walkPhase * 2) * 1.9 - 0.1) * 0.25
            : 6.2) * scale;
      ctx.translate(handX, handY);

      let weaponAngle = 0.25;
      let thrustOffset = 0;
      const wType = this.stats.weaponType?.attackType;

      if (isAttacking) {
        if (wType === "spear") {
          weaponAngle = isWindup ? 0.1 : Math.PI / 4;
          thrustOffset = isWindup ? -4 * scale : Math.sin((this.attackAnim / 0.65) * Math.PI) * 11 * scale;
        } else if (wType === "staff") {
          weaponAngle = isWindup ? -0.65 : -0.25 - Math.sin((this.attackAnim / 0.65) * Math.PI) * 0.45;
        } else if (isWindup) {
          weaponAngle = -1.05;
        } else {
          const swingArc = wType === "greatsword" ? 2.6 : 2.0;
          const progress = 1 - this.attackAnim / 0.65;
          weaponAngle = -1.05 + progress * swingArc;
        }
      } else {
        // 待機・歩行時の自然な腕振り連動
        const walkSwing = this.isMoving ? walkStride * 0.22 : Math.sin(this.animTime * 3.5) * 0.06;
        weaponAngle = 0.22 + walkSwing;
      }

      const hold = getWeaponHoldProfile(this.visualWeapon || this.equippedItems.weapon);
      ctx.translate(thrustOffset, 0);
      ctx.rotate(weaponAngle + (hold.angleOffset || 0));
      const drawWSize = wSize * hold.scale;
      ctx.drawImage(
        this.spriteCache.weaponCanvas,
        -drawWSize * hold.anchorX,
        -drawWSize * hold.anchorY,
        drawWSize,
        drawWSize
      );
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }
}
