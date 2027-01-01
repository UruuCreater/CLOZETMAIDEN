// 敵AI・ウェーブ湧き・エリート・ボス挙動（敵弾幕含む）・ドロップ（ジェム／宝箱／回復／マグネット）

import { getEnemySprite, getChestSprite, isEnemyPngReady } from "./sprites.js";
import { rollLootItem } from "./items.js";
import { sound } from "./audio.js";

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
};

export class EnemyManager {
  constructor(stage, opts = {}) {
    this.stage = stage;
    this.goldMult = 1 + (Number(opts.goldBonus) || 0);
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
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.bossRef = null;
    this.bossKills = 0;

    this.kills = 0;
    this.goldEarned = 0;
    this.lootEarned = [];
    this.pendingBossLoot = [];
  }

  spawnEnemy(kind, variant, player, { isElite = false, isBoss = false, timeFactor = 1, customPos = null } = {}) {
    const base = ENEMY_BASE[kind] || ENEMY_BASE.slime;
    const angle = Math.random() * Math.PI * 2;
    const dist = isBoss ? 320 : 360 + Math.random() * 140;

    const power = this.stage.stagePower * timeFactor;
    let hp = Math.round(base.hp * power);
    let atk = Math.round(base.atk * Math.sqrt(power));
    let speed = base.speed;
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
      gold *= 6;
      kbResist *= 0.4;
    }

    if (isBoss) {
      const b = customPos?.bossDef || this.stage.boss;
      const bossMult = customPos?.bossMult || 1;
      hp = Math.round(b.hp * bossMult);
      atk = Math.round(b.atk * Math.sqrt(bossMult));
      speed = b.speed;
      gold = Math.round(b.goldReward * bossMult);
      name = b.name;
    }

    const x = customPos?.x !== undefined ? customPos.x : player.x + Math.cos(angle) * dist;
    const y = customPos?.y !== undefined ? customPos.y : player.y + Math.sin(angle) * dist;

    const enemy = {
      kind,
      variant,
      name,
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

  damageEnemy(enemy, dmg, isCrit, kbX, kbY, textColor = null) {
    if (enemy.dead) return;
    const finalDmg = enemy.vulnTimer > 0 ? Math.max(1, Math.round(dmg * (enemy.vulnMult || 1.2))) : dmg;
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.13;

    enemy.vx += kbX * enemy.kbResist;
    enemy.vy += kbY * enemy.kbResist;

    this.damageTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 16,
      y: enemy.y - enemy.radius,
      text: isCrit ? `${finalDmg}!` : `${finalDmg}`,
      color: textColor || (isCrit ? "#fde047" : "#ffffff"),
      size: isCrit ? 17 : 13,
      life: 0.65,
      maxLife: 0.65,
    });

    if (isCrit) sound.playHit(true);

    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.kills += 1;
      this.goldEarned += Math.max(1, Math.round(enemy.gold * this.goldMult));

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
        const dropCount = 2;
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
        this.pickups.push({ type: "heal", x: enemy.x - 18, y: enemy.y + 10, bob: 0 });
      } else if (!enemy.isBoss) {
        const roll = Math.random();
        if (roll < 0.02) {
          this.pickups.push({ type: "heal", x: enemy.x, y: enemy.y, bob: Math.random() * 6 });
        } else if (roll < 0.03) {
          this.pickups.push({ type: "magnet", x: enemy.x, y: enemy.y, bob: Math.random() * 6 });
        }
      }

      if (enemy.isBoss) {
        this.bossKills += 1;
        this.enemyProjectiles = [];
        if (this.stage.isEndless) {
          // エンドレス：ボス撃破で回復ハートも追加ドロップして継続！
          this.pickups.push({ type: "heal", x: enemy.x - 24, y: enemy.y, bob: 0 });
          this.bossRef = null;
          sound.playBgm("battle");
        } else {
          this.bossDefeated = true;
        }
      }
    }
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
          this.spawnEnemy(pick.kind, pick.variant, player, {
            isElite: true,
            timeFactor: 1 + elapsedTime / 90,
          });
          if (onToast) onToast("⚠️ エリート敵が出現！（撃破で宝箱＆回復ドロップ）");
        }
      }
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
          customPos: { bossDef: b, bossMult },
        });
        sound.playBgm("boss");
        if (onToast) onToast(`👑 WAVE ${this.endlessBossWave} BOSS降臨: ${b.name}！`);
      }
    } else if (!this.bossSpawned && elapsedTime >= this.stage.bossTime) {
      this.bossSpawned = true;
      const b = this.stage.boss;
      this.spawnEnemy(b.kind, b.variant, player, { isBoss: true });
      sound.playBgm("boss");
      if (onToast) onToast(`👑 BOSS出現: ${b.name}！`);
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
      for (let i = 0; i < count; i++) {
        this.spawnEnemy(chosen.kind, chosen.variant, player, {
          timeFactor: 1 + elapsedTime / 95,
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
          this.damageEnemy(e, bDmg, false, 0, 0, "#fb923c");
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

      // 敵同士の押し出し
      for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
        const o = this.enemies[j];
        if (o.dead) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const od = Math.hypot(ox, oy);
        const minD = (e.radius + o.radius) * 0.78;
        if (od > 0 && od < minD) {
          const push = (minD - od) * 0.35;
          e.x += (ox / od) * push;
          e.y += (oy / od) * push;
          o.x -= (ox / od) * push;
          o.y -= (oy / od) * push;
        }
      }

      // プレイヤーとの接触判定
      if (dist < e.radius + player.radius - 4) {
        const res = player.takeDamage(e.atk);
        if (res.dodged) {
          this.addFloatingText(player.x, player.y - 24, "MISS!", "#72efdd");
        } else if (res.hit) {
          this.addFloatingText(player.x, player.y - 24, `-${res.dmg}`, "#fb7185");
        }
      }
    }

    // 5. 敵弾更新＆プレイヤー被弾判定
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.rot += dt * 9;

      const dist = Math.hypot(player.x - p.x, player.y - p.y);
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
      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (g.magnetized || dist < player.stats.pickupRange) {
        const pull = g.magnetized ? 540 : 340 + (player.stats.pickupRange - dist) * 2;
        g.x += (dx / (dist || 1)) * pull * dt;
        g.y += (dy / (dist || 1)) * pull * dt;
      }

      if (dist < 22) {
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
      const dx = player.x - orb.x;
      const dy = player.y - orb.y;
      const dist = Math.hypot(dx, dy);

      if (orb.magnetized || dist < player.stats.pickupRange * 1.15) {
        const pull = orb.magnetized ? 540 : 350 + (player.stats.pickupRange - dist) * 2;
        orb.x += (dx / (dist || 1)) * pull * dt;
        orb.y += (dy / (dist || 1)) * pull * dt;
      }

      if (dist < 24) {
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
      const dist = Math.hypot(player.x - c.x, player.y - c.y);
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
      const dist = Math.hypot(player.x - pk.x, player.y - pk.y);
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

  updateBossAI(e, dt, dx, dy, dist, aimAngle, player) {
    if (e.kind === "king_slime") {
      // キングスライム：突進チャージ
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= dt;
        if (e.bossDashTimer <= 0 && dist < 360) {
          e.bossDashTimer = 4.0;
          e.bossDashActive = 0.55;
          e.dashVx = (dx / dist) * e.speed * 3.1;
          e.dashVy = (dy / dist) * e.speed * 3.1;
        }
      }
    } else if (e.kind === "treant") {
      // トレント：じわじわ迫りつつ、8方向胞子弾＆ゴブリン召喚
      e.x += (dx / dist) * e.speed * dt;
      e.y += (dy / dist) * e.speed * dt;
      e.bossSkillTimer -= dt;
      if (e.bossSkillTimer <= 0) {
        e.bossSkillTimer = 3.2;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        sound.playEnemyShot();
        const count = 8;
        const offset = e.bossPhaseToggle ? Math.PI / 8 : 0;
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
        // 敵が少なければ手下ゴブリンを2体召喚
        if (this.enemies.length < 28 && e.bossPhaseToggle) {
          for (let s = 0; s < 2; s++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnEnemy("goblin", "forest", player, {
              timeFactor: 1.1,
              customPos: { x: e.x + Math.cos(ang) * 58, y: e.y + Math.sin(ang) * 58 },
            });
          }
        }
      }
    } else if (e.kind === "crystal_dragon") {
      // クリスタルドラゴン：突進＋3-wayクリスタルブレス＆全方位シャード弾幕
      if (e.bossDashActive > 0) {
        e.bossDashActive -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
        e.bossDashTimer -= dt;
        if (e.bossDashTimer <= 0 && dist < 380) {
          e.bossDashTimer = 5.2;
          e.bossDashActive = 0.5;
          e.dashVx = (dx / dist) * e.speed * 3.2;
          e.dashVy = (dy / dist) * e.speed * 3.2;
        }
      }

      e.bossSkillTimer -= dt;
      if (e.bossSkillTimer <= 0) {
        e.bossSkillTimer = 2.4;
        e.bossPhaseToggle = !e.bossPhaseToggle;
        sound.playEnemyShot();
        if (e.bossPhaseToggle) {
          // プレイヤー狙い3-wayクリスタルブレス
          for (const spread of [-0.26, 0, 0.26]) {
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle + spread,
              speed: 255,
              dmg: Math.round(e.atk * 0.85),
              radius: 8,
              color: "#38bdf8",
              style: "crystal",
              life: 3.0,
            });
          }
        } else {
          // 10方向プリズム弾幕
          const count = 10;
          for (let k = 0; k < count; k++) {
            this.fireEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: aimAngle + (Math.PI * 2 * k) / count,
              speed: 190,
              dmg: Math.round(e.atk * 0.78),
              radius: 7,
              color: "#c084fc",
              style: "crystal",
              life: 3.2,
            });
          }
        }
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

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
      const x = Math.round(pk.x);
      const y = Math.round(pk.y + by);
      if (pk.type === "heal") {
        // 可愛いドット絵ハート
        ctx.fillStyle = "rgba(255, 111, 165, 0.25)";
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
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
        // マグネット
        ctx.fillStyle = "rgba(114, 239, 221, 0.25)";
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.fill();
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

    // 敵本体
    for (const e of this.enemies) {
      const animSpeed = e.kind === "bat" || e.kind === "wolf" || e.kind === "crystal_dragon" ? 7 : 4;
      const frameIdx = Math.floor(e.animTime * animSpeed) % 2;
      const sprite = getEnemySprite(e.kind, e.variant, frameIdx);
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

      if (sprite) {
        ctx.save();
        ctx.translate(Math.round(e.x), Math.round(e.y));
        // PNG版は全敵右向き統一、レガシー16x16時のみ wolf を反転
        const flip = usePngSprites ? e.facing : e.kind === "wolf" ? (e.facing > 0 ? -1 : 1) : e.facing;
        ctx.scale(flip, 1);
        ctx.imageSmoothingEnabled = usePngSprites;
        if (e.hitFlash > 0) {
          ctx.filter = "brightness(2.8)";
        }
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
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

      // ミニHPバー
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
}
