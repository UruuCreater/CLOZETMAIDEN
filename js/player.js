// プレイヤー移動・ステータス合算・5武器種の自動攻撃＆エフェクト

import { WEAPON_TYPES, getEffectiveItemStats } from "./items.js";
import { CHAR_W, CHAR_H, WALK_FRAME_COUNT, WALK_ANIM_FPS } from "./sprites.js";
import { sound } from "./audio.js";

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
    title: "HP全回復＆最大HP +25",
    desc: "最大HPが増えて体力がしっかり回復する。",
    apply: (b, player) => {
      b.maxHpFlat += 25;
      player.recalcStats();
      player.hp = Math.min(player.stats.maxHp, player.hp + Math.round(player.stats.maxHp * 0.55));
    },
  },
  {
    id: "pickup_up",
    icon: "🧲",
    title: "ジェム回収範囲 +45%",
    desc: "離れた経験値ジェムを一気に吸い寄せる。",
    apply: (b) => { b.pickupMult += 0.45; },
  },
];

// 装備一式から基本ステータス（拠点表示用にも使用）を計算
export function calculateEquipmentStats(equippedItems) {
  const stats = {
    maxHp: 100,
    atk: 8,
    def: 2,
    moveSpeed: 135,
    attackSpeed: 0, // 追加倍率 (例: 0.15 = +15%)
    critRate: 0.05,
    dodge: 0.02,
    pickupRange: 64,
    reachPct: 0,
    expBonus: 0,
  };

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

  const weapon = equippedItems.weapon;
  const wType = WEAPON_TYPES[weapon?.weaponType || "sword"] || WEAPON_TYPES.sword;
  stats.weaponType = wType;
  stats.reach = Math.round(wType.reach * (1 + stats.reachPct));
  stats.attackInterval = Number((wType.attackInterval / (1 + stats.attackSpeed)).toFixed(2));
  stats.critRate = Math.min(0.85, stats.critRate);
  stats.dodge = Math.min(0.45, stats.dodge);

  return stats;
}

export class Player {
  constructor(equippedItems, spriteCache, elementSys = null) {
    this.equippedItems = equippedItems;
    this.spriteCache = spriteCache;
    this.elementSys = elementSys;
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
    };

    this.level = 1;
    this.exp = 0;
    this.nextExp = 24;

    this.stats = {};
    this.recalcStats();
    this.hp = this.stats.maxHp;

    this.invulnTimer = 0;
    this.attackCooldown = 0.25;
    this.attackAnim = 0; // 0..1 攻撃モーション残り
    this.attackDir = 0; // ラジアン
    this.swingSign = 1;

    // アクティブな斬撃エフェクト＆魔法弾
    this.effects = [];
    this.projectiles = [];
  }

  recalcStats() {
    const base = calculateEquipmentStats(this.equippedItems);
    const elemBonus = this.elementSys
      ? this.elementSys.getStatBonuses()
      : { atkMult: 1, attackSpeed: 0, moveSpeedMult: 1 };
    const prevMax = this.stats.maxHp || base.maxHp;
    const maxHp = Math.round(base.maxHp + this.buffs.maxHpFlat);
    const totalAspd = base.attackSpeed + this.buffs.attackSpeed + elemBonus.attackSpeed;

    this.stats = {
      ...base,
      maxHp,
      atk: Math.round(base.atk * this.buffs.atkMult * (elemBonus.atkMult || 1)),
      moveSpeed: Math.round(base.moveSpeed * this.buffs.moveSpeedMult * elemBonus.moveSpeedMult),
      critRate: Math.min(0.9, base.critRate + this.buffs.critRate),
      pickupRange: Math.round(base.pickupRange * this.buffs.pickupMult),
      reach: Math.round(base.reach * this.buffs.reachMult),
      attackInterval: Math.max(0.14, base.weaponType.attackInterval / (1 + totalAspd)),
    };

    if (this.hp !== undefined && maxHp > prevMax) {
      this.hp += maxHp - prevMax;
    }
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
    const dmg = Math.max(1, Math.round(rawDmg - this.stats.def * 0.65));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.55;
    sound.playPlayerHurt();
    return { hit: true, dodged: false, dmg };
  }

  update(dt, moveVec, enemies, onHitEnemy, onScreenShake) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.attackAnim > 0) this.attackAnim = Math.max(0, this.attackAnim - dt * 4.5);

    // 移動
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

    // 自動攻撃タイマー
    this.attackCooldown -= dt;
    if (this.attackCooldown <= 0) {
      const attacked = this.performAutoAttack(enemies, onHitEnemy, onScreenShake);
      this.attackCooldown = attacked ? this.stats.attackInterval : 0.12;
    }

    // エフェクト更新
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.life -= dt;
      if (ef.life <= 0) this.effects.splice(i, 1);
    }

    // 魔法弾更新
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.traveled += Math.hypot(p.vx * dt, p.vy * dt);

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
        this.projectiles.splice(i, 1);
      }
    }
  }

  performAutoAttack(enemies, onHitEnemy, onScreenShake) {
    const wt = this.stats.weaponType;
    const reach = this.stats.reach;

    // 索敵（最寄りの敵を探す）
    let nearest = null;
    let nearestDist = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }

    // 近くに敵が1体もいない場合は空振りしない（射程の1.6倍以内にいたら発動）
    const triggerRange = Math.max(reach * 1.45, 160);
    if (!nearest || nearestDist > triggerRange) return false;

    const aimAngle = Math.atan2(nearest.y - this.y, nearest.x - this.x);
    this.attackDir = aimAngle;
    this.attackAnim = 1;
    this.swingSign *= -1;
    sound.playSlash(wt.attackType);

    // 攻撃発動時の属性効果（かまいたち・爆炎竜巻・疾風雷鳴など）
    if (this.elementSys) {
      this.elementSys.onPlayerAttack(this, aimAngle);
    }

    const elemTint = this.elementSys?.getWeaponTint();

    if (wt.attackType === "staff") {
      // 魔法弾発射
      const speed = 360;
      const wPal = this.equippedItems.weapon?.palette;
      const color = elemTint?.color || wPal?.["1"] || "#f472b6";
      this.projectiles.push({
        x: this.x + Math.cos(aimAngle) * 16,
        y: this.y + Math.sin(aimAngle) * 16,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        radius: 9,
        traveled: 0,
        maxDist: reach,
        dmg: this.stats.atk,
        knockback: wt.knockback,
        splashRadius: Math.round((wt.splashRadius || 50) * this.buffs.reachMult),
        color,
      });
      return true;
    }

    // 近接武器（短剣・片手剣・大剣・槍）
    const halfArcRad = ((wt.arcAngle || 90) * Math.PI) / 360;
    const isSpear = wt.attackType === "spear";
    const spearHalfWidth = 22;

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
      color: elemTint?.color || this.equippedItems.weapon?.palette?.["1"] || "#ffffff",
      elemGlow: elemTint?.glow || null,
    });

    if (wt.attackType === "greatsword" && onScreenShake) {
      onScreenShake(3.5);
    }

    let hitAny = false;
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + e.radius) continue;

      let inHitbox = false;
      if (isSpear) {
        // 槍：前方一直線の矩形判定
        const forward = dx * Math.cos(aimAngle) + dy * Math.sin(aimAngle);
        const side = Math.abs(-dx * Math.sin(aimAngle) + dy * Math.cos(aimAngle));
        if (forward >= -6 && forward <= reach + e.radius && side <= spearHalfWidth + e.radius * 0.7) {
          inHitbox = true;
        }
      } else {
        // 扇状判定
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
        const isCrit = Math.random() < this.stats.critRate;
        const dmg = Math.round(this.stats.atk * (isCrit ? 1.8 : 1) * (0.94 + Math.random() * 0.12));
        const kbAng = Math.atan2(dy, dx);
        onHitEnemy(e, dmg, isCrit, Math.cos(kbAng) * wt.knockback, Math.sin(kbAng) * wt.knockback);
      }
    }

    if (hitAny) sound.playHit(false);
    return true;
  }

  draw(ctx, scale = 2) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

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
      }
      ctx.restore();
    }

    // 2. 魔法弾
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-2, -2, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. 足元の影
    ctx.fillStyle = "rgba(18, 12, 28, 0.34)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 19 * scale, 11 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. プレイヤー本体（オフスクリーンキャッシュ済み128x160高精細PNGを描画）
    const blinkSkip = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 22) % 2 === 0;
    if (!blinkSkip) {
      const isAttacking = this.attackAnim > 0;
      const isWindup = this.attackAnim > 0.65;
      const poseState = isAttacking ? (isWindup ? "attack0" : "attack1") : this.isMoving ? "walk" : "idle";
      const frame = this.spriteCache.getFrame(poseState, this.animTime);
      const drawW = CHAR_W * scale;
      const drawH = CHAR_H * scale;

      ctx.save();
      // 攻撃時の踏み込みステップ
      const lungeX = isAttacking
        ? this.facing * (isWindup ? -1.5 : Math.sin((this.attackAnim / 0.65) * Math.PI) * 3.5) * scale
        : 0;
      ctx.translate(Math.round(this.x + lungeX), Math.round(this.y));
      // 攻撃時のわずかな踏み込み傾き
      const tilt = isAttacking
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

      ctx.translate(thrustOffset, 0);
      ctx.rotate(weaponAngle);
      const wScale = wType === "greatsword" ? 1.25 : wType === "spear" ? 1.2 : 1.0;
      ctx.drawImage(
        this.spriteCache.weaponCanvas,
        -wSize * 0.24 * wScale,
        -wSize * 0.76 * wScale,
        wSize * wScale,
        wSize * wScale
      );
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }
}
