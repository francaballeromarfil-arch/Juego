"use strict";
(function () {
  const canvas = document.getElementById("game");
  const W = canvas.width;
  const H = canvas.height;
  const CONFIG = window.MilkTeethConfig;
  const WORLD = window.MilkTeethWorld;
  const SHOP_OFFERS = CONFIG.shopOffers;
  const BUTTONS = CONFIG.createButtons(W);
  const SHOP_BUY_BUTTON = BUTTONS.shopBuy;
  const SHOP_NEXT_BUTTON = BUTTONS.shopNext;
  const renderer = window.MilkTeethRenderer(canvas);
  const keys = new Set();
  const mouse = { x: W / 2, y: H / 2 };
  const trees = WORLD.createTrees(W, H);
  let state = "menu";
  let player;
  let enemies = [];
  let boss = null;
  let bossDefeated = false;
  let items = [];
  let round = 1;
  let score = 0;
  let teeth = 0;
  let best = loadBest();
  let attackCooldown = 0;
  let attackFlash = 0;
  let message = "";
  let messageTimer = 0;
  let lastTime = 0;

  function loadBest() {
    try { return Number(localStorage.getItem(CONFIG.storageKey)) || 0; }
    catch (error) { return 0; }
  }

  function saveBest() {
    if (score <= best) return;
    best = score;
    try { localStorage.setItem(CONFIG.storageKey, String(best)); }
    catch (error) { /* The game remains playable when storage is unavailable. */ }
  }

  function resetGame() {
    player = WORLD.createPlayer(W, H, CONFIG.player);
    enemies = [];
    items = [];
    round = 1;
    score = 0;
    teeth = 0;
    attackCooldown = 0;
    attackFlash = 0;
    beginRound();
    state = "playing";
  }

  function beginRound() {
    boss = null;
    bossDefeated = false;
    const wave = WORLD.createRound(round, player, W, H, CONFIG.damageGrowth);
    items = [wave.bag];
    enemies = wave.enemies;
  }

  function spawnBoss() {
    boss = WORLD.createBoss(round, player, W, CONFIG.damageGrowth);
    message = "THE FOREST WARDEN HAS ARRIVED";
    messageTimer = 2.5;
  }

  function screenPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height };
  }

  function attack() {
    if (attackCooldown > 0 || state !== "playing") return;
    attackCooldown = .42;
    attackFlash = .2;
    let hit = false;
    enemies.forEach(function (enemy) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 76) {
        const dot = (dx * player.facingX + dy * player.facingY) / (distance || 1);
        if (dot > -.15) {
          enemy.hp -= player.damage;
          hit = true;
        }
      }
    });
    if (boss) {
      const dx = boss.x - player.x;
      const dy = boss.y - player.y;
      const distance = Math.hypot(dx, dy);
      const dot = (dx * player.facingX + dy * player.facingY) / (distance || 1);
      if (distance < 76 && dot > -.15) {
        boss.hp -= player.damage;
        hit = true;
      }
    }
    if (hit) score += 2;
  }

  function update(dt) {
    if (state !== "playing") return;
    attackCooldown = Math.max(0, attackCooldown - dt);
    attackFlash = Math.max(0, attackFlash - dt);
    player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.dodge = Math.max(0, player.dodge - dt);
    messageTimer = Math.max(0, messageTimer - dt);
    let mx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let my = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    const length = Math.hypot(mx, my);
    if (length > 0) {
      mx /= length;
      my /= length;
      player.facingX = mx;
      player.facingY = my;
    }
    const speed = player.speed * (player.dodge > 0 ? 3.2 : 1);
    player.x = WORLD.clamp(player.x + mx * speed * dt, 28, W - 28);
    player.y = WORLD.clamp(player.y + my * speed * dt, 70, H - 28);

    WORLD.updateEnemies(enemies, player, dt);

    WORLD.updateBoss(boss, player, dt, W, H);

    enemies = enemies.filter(function (enemy) {
      if (enemy.hp > 0) return true;
      score += 10 + round * 2;
      if (Math.random() < .18) items.push({ type: "apple", x: enemy.x, y: enemy.y });
      return false;
    });

    items = items.filter(function (item) {
      if (Math.hypot(item.x - player.x, item.y - player.y) > 28) return true;
      if (item.type === "bag") {
        teeth += 10;
        score += 50;
        message = "TOOTH BAG FOUND  +10 TEETH";
        messageTimer = 2;
      } else {
        player.hp = Math.min(player.maxHp, player.hp + 25);
        message = "APPLE  +25 HEALTH";
        messageTimer = 1.5;
      }
      return false;
    });

    if (boss && boss.hp <= 0) {
      score += 100 + round * 20;
      boss = null;
      bossDefeated = true;
    }

    if (player.hp <= 0) {
      player.hp = 0;
      saveBest();
      state = "gameover";
      return;
    }
    const hasToothBag = items.some(function (item) { return item.type === "bag"; });
    if (enemies.length === 0 && !hasToothBag && !boss && !bossDefeated) {
      spawnBoss();
    }
    if (enemies.length === 0 && !hasToothBag && bossDefeated) {
      saveBest();
      state = "shop";
    }
  }

  function isHover(x, y, width, height) {
    return mouse.x >= x && mouse.x <= x + width && mouse.y >= y && mouse.y <= y + height;
  }

  canvas.addEventListener("pointermove", function (event) {
    const point = screenPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    if (state === "playing") {
      const dx = point.x - player.x;
      const dy = point.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 4) {
        player.facingX = dx / distance;
        player.facingY = dy / distance;
      }
    }
  });

  canvas.addEventListener("pointerdown", function (event) {
    const point = screenPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    if (state === "paused") {
      if (isHover(BUTTONS.resume.x, BUTTONS.resume.y, BUTTONS.resume.width, BUTTONS.resume.height)) state = "playing";
    } else if (state === "menu" && isHover(BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.width, BUTTONS.start.height)) resetGame();
    else if (state === "gameover" && isHover(BUTTONS.playAgain.x, BUTTONS.playAgain.y, BUTTONS.playAgain.width, BUTTONS.playAgain.height)) resetGame();
    else if (state === "shop") {
      const offer = SHOP_OFFERS.find(function (item) {
        return isHover(SHOP_BUY_BUTTON.x, item.y, SHOP_BUY_BUTTON.width, SHOP_BUY_BUTTON.height);
      });
      if (offer) buy(offer);
      else if (isHover(SHOP_NEXT_BUTTON.x, SHOP_NEXT_BUTTON.y, SHOP_NEXT_BUTTON.width, SHOP_NEXT_BUTTON.height)) nextRound();
    } else if (state === "playing") attack();
  });

  function buy(offer) {
    if (teeth < offer.cost) {
      message = "NOT ENOUGH TEETH";
      messageTimer = 1.5;
      return;
    }
    teeth -= offer.cost;
    if (offer.key === "damage") player.damage += 10;
    if (offer.key === "health") player.hp = Math.min(player.maxHp, player.hp + 35);
    if (offer.key === "speed") player.speed *= 1.15;
  }

  function nextRound() {
    if (round >= CONFIG.roundCount) {
      saveBest();
      state = "victory";
      return;
    }
    round++;
    items = [];
    beginRound();
    state = "playing";
  }

  window.addEventListener("keydown", function (event) {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(key) >= 0) event.preventDefault();
    keys.add(key);
    if (key === "escape") {
      if (state === "playing") state = "paused";
      else if (state === "paused") state = "playing";
    }
    if (key === "j") attack();
    if (key === " " && state === "playing" && player.dodgeCooldown <= 0) {
      let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
      const distance = Math.hypot(dx, dy) || 1;
      player.facingX = dx ? dx / distance : player.facingX;
      player.facingY = dy ? dy / distance : player.facingY;
      player.dodge = .22;
      player.dodgeCooldown = 1.1;
      player.invulnerable = .35;
      if (!dx && !dy) {
        player.x = WORLD.clamp(player.x + player.facingX * 65, 28, W - 28);
        player.y = WORLD.clamp(player.y + player.facingY * 65, 70, H - 28);
      }
    }
    if (key === "e" && state === "shop") nextRound();
  });
  window.addEventListener("keyup", function (event) { keys.delete(event.key.toLowerCase()); });
  window.addEventListener("blur", function () { keys.clear(); });

  function draw() {
    renderer.draw({
      state, player, enemies, boss, items, round, roundCount: CONFIG.roundCount, score, teeth, best,
      attackFlash, message, messageTimer, trees, mouse,
      buttons: BUTTONS,
      shopOffers: SHOP_OFFERS,
      shopBuyButton: SHOP_BUY_BUTTON,
      shopNextButton: SHOP_NEXT_BUTTON
    });
  }

  function frame(time) {
    const dt = Math.min((time - lastTime) / 1000 || 0, .04);
    lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}());
