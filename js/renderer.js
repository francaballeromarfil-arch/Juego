"use strict";
(function (global) {
  global.MilkTeethRenderer = function (canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    function roundedRect(x, y, width, height, radius) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
    }

    function button(label, x, y, width, height, hovered) {
      ctx.fillStyle = hovered ? "#52dfbd" : "#32b9a2";
      roundedRect(x, y, width, height, 9);
      ctx.fill();
      ctx.strokeStyle = "#b7ffe6";
      ctx.lineWidth = 2;
      roundedRect(x + 1, y + 1, width - 2, height - 2, 8);
      ctx.stroke();
      ctx.fillStyle = "#102d2b";
      ctx.font = "bold 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x + width / 2, y + height / 2 + 7);
    }

    function isHover(mouse, x, y, width, height) {
      return mouse.x >= x && mouse.x <= x + width && mouse.y >= y && mouse.y <= y + height;
    }

    function drawBar(x, y, width, height, value, max, color, background) {
      const fillWidth = width * Math.max(0, Math.min(1, value / max));
      ctx.fillStyle = background;
      roundedRect(x, y, width, height, 7);
      ctx.fill();
      ctx.fillStyle = color;
      roundedRect(x, y, fillWidth, height, 7);
      ctx.fill();
      ctx.strokeStyle = "#f4f3df";
      ctx.lineWidth = 1;
      roundedRect(x, y, width, height, 7);
      ctx.stroke();
    }

    function drawBackground(trees) {
      ctx.fillStyle = "#244b3e";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#32694f";
      for (let i = 0; i < 16; i++) {
        const x = (i * 257 + 19) % W;
        const y = (i * 173 + 11) % H;
        ctx.beginPath();
        ctx.ellipse(x, y, 95, 34, i * .6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#b3bf68";
      ctx.globalAlpha = .2;
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo((i * 83) % W, 0);
        ctx.lineTo((i * 109 + 380) % W, H);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const tree of trees) {
        ctx.fillStyle = "#122e2b";
        ctx.beginPath();
        ctx.ellipse(tree.x + 7, tree.y + 11, tree.radius * .95, tree.radius * .72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#23805b";
        ctx.beginPath();
        ctx.arc(tree.x, tree.y, tree.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#53a86e";
        ctx.beginPath();
        ctx.arc(tree.x - tree.radius * .22, tree.y - tree.radius * .24, tree.radius * .62, 0, Math.PI * 2);
        ctx.fill();
      }
      const vignette = ctx.createRadialGradient(W / 2, H / 2, 110, W / 2, H / 2, 560);
      vignette.addColorStop(0, "transparent");
      vignette.addColorStop(1, "#071928b8");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);
    }

    function drawPlayer(player, attackFlash) {
      if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) return;
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.fillStyle = "#0006";
      ctx.beginPath();
      ctx.ellipse(2, 12, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (player.dodge > 0) {
        ctx.globalAlpha = .45;
        ctx.fillStyle = "#a7f3e8";
        ctx.beginPath();
        ctx.arc(-player.facingX * 22, -player.facingY * 22, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "#f3bb72";
      ctx.beginPath();
      ctx.arc(0, -4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#36b7a3";
      ctx.beginPath();
      ctx.ellipse(0, 3, 14, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c17b44";
      ctx.beginPath();
      ctx.ellipse(player.facingX * 5, -12, 15, 5, Math.atan2(player.facingY, player.facingX), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f6d989";
      ctx.beginPath();
      ctx.arc(player.facingX * 5, -4 + player.facingY * 4, 2, 0, Math.PI * 2);
      ctx.fill();
      if (attackFlash > 0) {
        ctx.strokeStyle = "#ffe082";
        ctx.lineWidth = 5;
        ctx.globalAlpha = attackFlash * 3;
        ctx.beginPath();
        ctx.arc(0, 0, 39, -Math.PI * .72, Math.PI * .72);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawEnemy(enemy) {
      ctx.fillStyle = "#0007";
      ctx.beginPath();
      ctx.ellipse(enemy.x + 2, enemy.y + 10, enemy.radius + 3, enemy.radius * .65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = enemy.radius > 15 ? "#963d56" : "#633f65";
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = enemy.radius > 15 ? "#d66b66" : "#ad6e96";
      ctx.beginPath();
      ctx.arc(enemy.x - enemy.radius * .23, enemy.y - enemy.radius * .25, enemy.radius * .65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffdd73";
      ctx.fillRect(enemy.x - 6, enemy.y - 3, 3, 4);
      ctx.fillRect(enemy.x + 3, enemy.y - 3, 3, 4);
      const barWidth = enemy.radius * 2;
      ctx.fillStyle = "#392f4b";
      ctx.fillRect(enemy.x - barWidth / 2, enemy.y - enemy.radius - 9, barWidth, 4);
      ctx.fillStyle = "#ff647c";
      ctx.fillRect(enemy.x - barWidth / 2, enemy.y - enemy.radius - 9, barWidth * Math.max(0, enemy.hp / enemy.maxHp), 4);
    }

    function drawBoss(boss) {
      if (!boss) return;
      if (boss.mode === "windup") {
        ctx.save();
        ctx.globalAlpha = .35 + Math.sin(performance.now() / 90) * .12;
        ctx.fillStyle = boss.attackType === "slam" ? "#ec493b" : "#f2a13b";
        ctx.beginPath();
        ctx.arc(boss.targetX, boss.targetY, boss.attackType === "slam" ? 82 : 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = .9;
        ctx.strokeStyle = "#ffcf70";
        ctx.lineWidth = 3;
        if (boss.attackType === "charge") {
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y);
          ctx.lineTo(boss.targetX, boss.targetY);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(boss.targetX, boss.targetY, boss.attackType === "slam" ? 82 : 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (boss.mode === "charge") {
        ctx.strokeStyle = "#f2a13b";
        ctx.globalAlpha = .7;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y);
        ctx.lineTo(boss.x + boss.chargeX * 100, boss.y + boss.chargeY * 100);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = "#0008";
      ctx.beginPath();
      ctx.ellipse(boss.x + 3, boss.y + 16, 37, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = boss.mode === "charge" ? "#ff7043" : "#592f50";
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a84c70";
      ctx.beginPath();
      ctx.arc(boss.x - 7, boss.y - 7, boss.radius * .63, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe49a";
      ctx.beginPath();
      ctx.moveTo(boss.x - 16, boss.y - 22);
      ctx.lineTo(boss.x - 23, boss.y - 43);
      ctx.lineTo(boss.x - 3, boss.y - 26);
      ctx.moveTo(boss.x + 16, boss.y - 22);
      ctx.lineTo(boss.x + 23, boss.y - 43);
      ctx.lineTo(boss.x + 3, boss.y - 26);
      ctx.fill();
      ctx.fillStyle = "#ffec79";
      ctx.fillRect(boss.x - 13, boss.y - 5, 6, 5);
      ctx.fillRect(boss.x + 7, boss.y - 5, 6, 5);
    }

    function drawItem(item) {
      ctx.save();
      ctx.translate(item.x, item.y);
      if (item.type === "bag") {
        ctx.fillStyle = "#ffe082";
        ctx.font = "27px serif";
        ctx.textAlign = "center";
        ctx.fillText("✦", 0, 8);
        ctx.fillStyle = "#e3ffff";
        ctx.font = "bold 11px Trebuchet MS";
        ctx.fillText("TEETH", 0, 23);
      } else {
        ctx.fillStyle = "#ff5b56";
        ctx.beginPath();
        ctx.arc(0, 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#8ee071";
        ctx.beginPath();
        ctx.ellipse(4, -9, 6, 3, -.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawHud(game) {
      ctx.fillStyle = "#13232bdd";
      ctx.fillRect(0, 0, W, 55);
      ctx.fillStyle = "#f4f3df";
      ctx.textAlign = "left";
      ctx.font = "bold 16px Trebuchet MS";
      ctx.fillText("ROUND " + game.round + " / " + game.roundCount, 22, 25);
      ctx.fillStyle = "#ffe082";
      ctx.font = "14px Trebuchet MS";
      ctx.fillText("TEETH " + game.teeth, 22, 45);
      drawBar(180, 18, 220, 19, game.player.hp, game.player.maxHp, "#ff6b72", "#543142");
      if (game.boss) {
        drawBar(420, 18, 320, 19, game.boss.hp, game.boss.maxHp, "#bb5bd7", "#39304d");
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "bold 12px Trebuchet MS";
        ctx.fillText("FOREST WARDEN  " + Math.ceil(game.boss.hp) + " / " + game.boss.maxHp, 580, 32);
      }
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "bold 12px Trebuchet MS";
      ctx.fillText("HEALTH " + Math.ceil(game.player.hp) + " / " + game.player.maxHp, 290, 32);
      ctx.textAlign = "right";
      ctx.font = "bold 15px Trebuchet MS";
      ctx.fillStyle = "#f5efd8";
      ctx.fillText("SCORE " + game.score, W - 22, 25);
      ctx.fillStyle = "#bdc7ae";
      ctx.font = "13px Trebuchet MS";
      ctx.fillText("BEST " + game.best, W - 22, 45);
      ctx.textAlign = "left";
    }

    function overlay(title, subtitle) {
      ctx.fillStyle = "#10182eeb";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe082";
      ctx.font = "bold 47px Trebuchet MS";
      ctx.fillText(title, W / 2, 190);
      ctx.fillStyle = "#f4f3df";
      ctx.font = "18px Trebuchet MS";
      ctx.fillText(subtitle, W / 2, 229);
      ctx.textAlign = "left";
    }

    function drawMenu(game) {
      drawBackground(game.trees);
      overlay("MILK TEETH", "Your hunting party is gone. Find the bags. Survive the forest.");
      ctx.fillStyle = "#c9ded6";
      ctx.textAlign = "center";
      ctx.font = "16px Trebuchet MS";
      ctx.fillText(game.roundCount + " rounds · Fight creatures · Collect teeth · Upgrade your gear", W / 2, 278);
      ctx.fillText("Best score: " + game.best, W / 2, 310);
      const start = game.buttons.start;
      button("START GAME", start.x, start.y, start.width, start.height, isHover(game.mouse, start.x, start.y, start.width, start.height));
      ctx.fillStyle = "#c9ded6";
      ctx.font = "14px Trebuchet MS";
      ctx.fillText("WASD move  ·  SPACE dodge  ·  CLICK / J attack  ·  ESC pause", W / 2, 448);
      ctx.textAlign = "left";
    }

    function drawShop(game) {
      drawBackground(game.trees);
      overlay("ROUND " + game.round + " CLEARED", "Catch your breath and spend teeth before the next hunt.");
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe082";
      ctx.font = "bold 18px Trebuchet MS";
      ctx.fillText("TEETH: " + game.teeth, W / 2, 276);
      game.shopOffers.forEach(function (offer) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#f4f3df";
        ctx.font = "bold 16px Trebuchet MS";
        ctx.fillText(offer.label, 260, offer.y + 21);
        ctx.fillStyle = "#c9ded6";
        ctx.font = "14px Trebuchet MS";
        ctx.fillText(offer.detail + " · " + offer.cost + " teeth", 260, offer.y + 43);
        const buy = game.shopBuyButton;
        button("BUY", buy.x, offer.y, buy.width, buy.height, isHover(game.mouse, buy.x, offer.y, buy.width, buy.height));
      });
      const next = game.shopNextButton;
      const nextLabel = game.round >= game.roundCount ? "FINISH" : "NEXT ROUND";
      button(nextLabel, next.x, next.y, next.width, next.height, isHover(game.mouse, next.x, next.y, next.width, next.height));
      ctx.textAlign = "left";
    }

    function drawEnd(game, won) {
      drawBackground(game.trees);
      overlay(won ? "YOU SURVIVED" : "THE FOREST CLAIMED YOU", won ? "All ten rounds are complete. Your hunting party is avenged." : "The hunt is over. The forest keeps its secrets.");
      ctx.textAlign = "center";
      ctx.fillStyle = "#f5efd8";
      ctx.font = "bold 21px Trebuchet MS";
      ctx.fillText("FINAL SCORE: " + game.score, W / 2, 300);
      ctx.font = "16px Trebuchet MS";
      ctx.fillStyle = "#d4dfc5";
      ctx.fillText("BEST SCORE: " + game.best, W / 2, 330);
      const playAgain = game.buttons.playAgain;
      button("PLAY AGAIN", playAgain.x, playAgain.y, playAgain.width, playAgain.height, isHover(game.mouse, playAgain.x, playAgain.y, playAgain.width, playAgain.height));
      ctx.textAlign = "left";
    }

    function drawPaused(game) {
      overlay("PAUSED", "Press ESC to return to the hunt.");
      const resume = game.buttons.resume;
      button("RESUME  (ESC)", resume.x, resume.y, resume.width, resume.height, isHover(game.mouse, resume.x, resume.y, resume.width, resume.height));
    }

    function draw(game) {
      if (game.state === "menu") {
        drawMenu(game);
        return;
      }
      drawBackground(game.trees);
      game.items.forEach(drawItem);
      game.enemies.forEach(drawEnemy);
      drawBoss(game.boss);
      drawPlayer(game.player, game.attackFlash);
      drawHud(game);

      if (game.messageTimer > 0 && game.state === "playing") {
        ctx.textAlign = "center";
        ctx.fillStyle = "#f5d477";
        ctx.font = "bold 18px Trebuchet MS";
        ctx.fillText(game.message, W / 2, 88);
        ctx.textAlign = "left";
      }
      if (game.state === "shop") drawShop(game);
      else if (game.state === "paused") drawPaused(game);
      else if (game.state === "gameover") drawEnd(game, false);
      else if (game.state === "victory") drawEnd(game, true);
    }

    return { draw: draw };
  };
}(window));
