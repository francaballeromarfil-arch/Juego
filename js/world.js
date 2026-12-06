"use strict";
(function (global) {
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createTrees(width, height) {
    const trees = [];
    for (let i = 0; i < 42; i++) {
      const x = (i * 193 + 61) % width;
      const y = (i * 127 + 39) % height;
      const radius = 14 + (i * 17 % 20);
      if (Math.hypot(x - width / 2, y - height / 2) > 160) trees.push({ x, y, radius });
    }
    return trees;
  }

  function createPlayer(width, height, settings) {
    return {
      x: width / 2,
      y: height / 2,
      radius: settings.radius,
      hp: settings.health,
      maxHp: settings.health,
      speed: settings.speed,
      damage: settings.damage,
      facingX: 1,
      facingY: 0,
      dodge: 0,
      dodgeCooldown: 0,
      invulnerable: 0
    };
  }

  function createRound(round, player, width, height, damageGrowth) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 115 + Math.random() * 95;
    const bag = {
      type: "bag",
      x: clamp(player.x + Math.cos(angle) * distance, 50, width - 50),
      y: clamp(player.y + Math.sin(angle) * distance, 65, height - 45)
    };
    const enemies = [];
    const damageScale = 1 + (round - 1) * damageGrowth;

    for (let i = 0; i < 3 + round * 2; i++) {
      let x;
      let y;
      do {
        const edge = Math.floor(Math.random() * 4);
        x = edge < 2 ? Math.random() * width : (edge === 2 ? -15 : width + 15);
        y = edge >= 2 ? Math.random() * height : (edge === 0 ? -15 : height + 15);
      } while (Math.hypot(x - player.x, y - player.y) < 190);

      const brute = round >= 4 && Math.random() < Math.min(.12 + round * .025, .35);
      const hp = brute ? 100 + round * 6 : 45 + round * 4;
      enemies.push({
        x: x,
        y: y,
        hp: hp,
        maxHp: hp,
        speed: brute ? 42 + round * 1.5 : 57 + round * 2,
        damage: Math.round((brute ? 19 : 10) * damageScale),
        radius: brute ? 19 : 14,
        attack: 0
      });
    }
    return { bag: bag, enemies: enemies };
  }

  function createBoss(round, player, width, damageGrowth) {
    const damageScale = 1 + (round - 1) * damageGrowth;
    return {
      x: width / 2,
      y: 105,
      radius: 29,
      hp: 250 + round * 45,
      maxHp: 250 + round * 45,
      speed: 48 + round * 1.6,
      damage: Math.round(14 * damageScale),
      mode: "approach",
      attackType: "slam",
      nextAttack: "slam",
      attackTimer: 1.2,
      targetX: player.x,
      targetY: player.y,
      chargeX: 0,
      chargeY: 0,
      chargeHit: false
    };
  }

  function updateEnemies(enemies, player, dt) {
    enemies.forEach(function (enemy) {
      enemy.attack += dt;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance > player.radius + enemy.radius) {
        enemy.x += dx / distance * enemy.speed * dt;
        enemy.y += dy / distance * enemy.speed * dt;
      } else if (player.invulnerable <= 0 && enemy.attack >= .75) {
        player.hp -= enemy.damage;
        player.invulnerable = .45;
        enemy.attack = 0;
      }
    });
  }

  function updateBoss(boss, player, dt, width, height) {
    if (!boss || boss.hp <= 0) return;
    if (boss.mode === "approach") {
      const dx = player.x - boss.x;
      const dy = player.y - boss.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance > boss.radius + player.radius + 22) {
        boss.x += dx / distance * boss.speed * dt;
        boss.y += dy / distance * boss.speed * dt;
      }
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.attackType = boss.nextAttack;
        boss.nextAttack = boss.nextAttack === "slam" ? "charge" : "slam";
        boss.targetX = player.x;
        boss.targetY = player.y;
        const targetDistance = Math.hypot(boss.targetX - boss.x, boss.targetY - boss.y) || 1;
        boss.chargeX = (boss.targetX - boss.x) / targetDistance;
        boss.chargeY = (boss.targetY - boss.y) / targetDistance;
        boss.chargeHit = false;
        boss.mode = "windup";
        boss.attackTimer = boss.attackType === "slam" ? .9 : .7;
      }
      return;
    }

    if (boss.mode === "windup") {
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        if (boss.attackType === "slam") {
          if (Math.hypot(player.x - boss.targetX, player.y - boss.targetY) <= 82 && player.invulnerable <= 0) {
            player.hp -= boss.damage;
            player.invulnerable = .45;
          }
          boss.mode = "recover";
          boss.attackTimer = 1.1;
        } else {
          boss.mode = "charge";
          boss.attackTimer = .38;
        }
      }
      return;
    }

    if (boss.mode === "charge") {
      boss.x = clamp(boss.x + boss.chargeX * 620 * dt, boss.radius, width - boss.radius);
      boss.y = clamp(boss.y + boss.chargeY * 620 * dt, 75 + boss.radius, height - boss.radius);
      if (!boss.chargeHit && Math.hypot(player.x - boss.x, player.y - boss.y) < boss.radius + player.radius + 10) {
        if (player.invulnerable <= 0) player.hp -= boss.damage;
        player.invulnerable = .45;
        boss.chargeHit = true;
      }
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.mode = "recover";
        boss.attackTimer = 1;
      }
      return;
    }

    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      boss.mode = "approach";
      boss.attackTimer = .55;
    }
  }

  global.MilkTeethWorld = {
    clamp: clamp,
    createTrees: createTrees,
    createPlayer: createPlayer,
    createRound: createRound,
    createBoss: createBoss,
    updateEnemies: updateEnemies,
    updateBoss: updateBoss
  };
}(window));
