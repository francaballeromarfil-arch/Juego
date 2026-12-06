"use strict";
(function (global) {
  global.MilkTeethConfig = {
    roundCount: 10,
    damageGrowth: .15,
    storageKey: "milkTeethBest",
    player: { radius: 12, health: 100, speed: 190, damage: 30 },
    shopOffers: [
      { key: "damage", label: "STRONGER ATTACK", detail: "+10 attack damage", cost: 15, y: 305 },
      { key: "health", label: "HEARTY STEW", detail: "Restore 35 health", cost: 12, y: 378 },
      { key: "speed", label: "LIGHTER BOOTS", detail: "+15% movement speed", cost: 18, y: 451 }
    ],
    createButtons: function (width) {
      return {
        start: { x: width / 2 - 100, y: 355, width: 200, height: 54 },
        playAgain: { x: width / 2 - 100, y: 370, width: 200, height: 54 },
        resume: { x: width / 2 - 110, y: 340, width: 220, height: 54 },
        shopBuy: { x: 625, width: 100, height: 48 },
        shopNext: { x: width / 2 - 95, y: 526, width: 190, height: 52 }
      };
    }
  };
}(window));
