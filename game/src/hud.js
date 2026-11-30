// The HUD and the screens: everything the player reads that is not the
// world itself. Health, hunger and flame bars; the day dial; the inventory;
// the crafting bar; toasts; and the title, pause, victory and game-over
// screens. The HUD is drawn in the same painted style as the world.

import { VIEW, VITALS, FLAME, DAY } from './config.js';
import { recipeList, canAfford } from './craft.js';
import { dayLabel, sunArc, phaseAt } from './daynight.js';

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(0, w * Math.min(1, frac)), h, 5);
  ctx.fill();
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 8, y + h / 2 + 0.5);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The top-left vitals: health, hunger and the lantern flame. */
export function drawVitals(ctx, player) {
  const x = 18;
  let y = 16;
  bar(ctx, x, y, 240, 20, player.health / VITALS.healthMax, '#c94f6d', `${Math.ceil(player.health)}`, '♥');
  y += 30;
  bar(ctx, x, y, 240, 20, player.hunger / VITALS.hungerMax, '#d9a441', `${Math.ceil(player.hunger)}`, '🌾');
  y += 30;
  const flameFrac = player.flame / FLAME.max;
  const flameFill = player.flame <= 0 ? '#5c5c6e' : player.flame < 25 ? '#ff5a2f' : '#ffb347';
  bar(ctx, x, y, 240, 20, flameFrac, flameFill, `${Math.ceil(player.flame)}`, '🏮');
  if (player.flame <= 0) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('FLAME OUT — the cold bites!', x, y + 36);
  }
}

/** The day dial: a sun/moon arc with the day and the objective. */
export function drawDayDial(ctx, game) {
  const cx = VIEW.width / 2;
  const cy = 46;
  const r = 40;
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy + 14, r + 10, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy + 14, r, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI - sunArc(game.time) * Math.PI;
  const sx = cx + Math.cos(a) * r;
  const sy = cy + 14 - Math.sin(a) * r;
  const night = phaseAt(game.time) === 'night' || phaseAt(game.time) === 'dusk';
  ctx.fillStyle = night ? '#e8e4ff' : '#ffd166';
  ctx.beginPath();
  ctx.arc(sx, sy, night ? 9 : 11, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.85)';
    ctx.beginPath();
    ctx.arc(sx + 4, sy - 3, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dayLabel(game.day, game.time), cx, cy + 40);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#d9c9a3';
  ctx.fillText(game.day > DAY.nightsToWin ? '' : `Survive until dawn of day ${DAY.nightsToWin + 1}`, cx, cy + 58);
}

/** The inventory chips, top-right, with counts. */
export function drawInventory(ctx, player) {
  const items = [
    ['🪵', 'wood'],
    ['🪨', 'stone'],
    ['🌿', 'fiber'],
    ['🫐', 'berry'],
    ['🍄', 'mushroom'],
    ['✨', 'moth'],
  ];
  const chipW = 62;
  const x0 = VIEW.width - 18 - items.length * chipW;
  items.forEach(([icon, key], i) => {
    const x = x0 + i * chipW;
    ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
    roundRect(ctx, x, 16, chipW - 6, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f4e8c8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${player.inventory[key] ?? 0}`, x + 8, 34);
  });
}

/** The crafting bar along the bottom: four recipes, keys, costs, afford state. */
export function drawCraftBar(ctx, player, selected) {
  const recipes = recipeList();
  const cardW = 196;
  const cardH = 52;
  const x0 = (VIEW.width - recipes.length * (cardW + 10)) / 2;
  const y = VIEW.height - cardH - 14;
  recipes.forEach((r, i) => {
    const x = x0 + i * (cardW + 10);
    const afford = canAfford(player.inventory, r);
    const isSel = selected === r.id;
    ctx.fillStyle = isSel ? 'rgba(255, 179, 71, 0.9)' : 'rgba(20, 16, 10, 0.78)';
    roundRect(ctx, x, y, cardW, cardH, 9);
    ctx.fill();
    if (!afford) ctx.globalAlpha = 0.55;
    ctx.fillStyle = isSel ? '#2b2118' : '#f4e8c8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 10, y + 15);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = isSel ? '#4a3520' : '#d9c9a3';
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillText(cost, x + 10, y + 35);
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = '#d9c9a3';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · Click gather / catch · Space lantern swing · E eat berry · 1–4 build · M mute', VIEW.width / 2, y - 10);
}

/** The ghost of the structure about to be placed, at the mouse. */
export function drawBuildGhost(ctx, player, mouseX, mouseY, camera) {
  if (!player.buildMode) return;
  const recipe = recipeList().find((r) => r.id === player.buildMode);
  if (!recipe) return;
  const wx = mouseX + camera.x;
  const wy = mouseY + camera.y;
  const d = Math.hypot(wx - player.x, wy - player.y);
  const ok = canAfford(player.inventory, recipe) && d <= 170;
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = ok ? '#7CFC9A' : '#ff6b6b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(wx, wy, recipe.id === 'campfire' ? 24 : 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = ok ? 'rgba(124, 252, 154, 0.25)' : 'rgba(255, 107, 107, 0.25)';
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = ok ? '#b8ffce' : '#ffb3b3';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ok ? `Place ${recipe.name}` : 'Too far or not enough', wx, wy - 30);
}

/** Toasts: short objective lines that fade under the day dial. */
export function drawToasts(ctx, toasts) {
  let y = 132;
  for (const t of toasts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.fillStyle = 'rgba(20, 16, 10, 0.78)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(t.text).width + 28;
    roundRect(ctx, VIEW.width / 2 - w / 2, y, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text, VIEW.width / 2, y + 15);
    y += 34;
  }
  ctx.globalAlpha = 1;
}

/** A red flash at the screen edges while Wren is hurt. */
export function drawHurtFlash(ctx, player) {
  if (player.hurtT <= 0) return;
  const a = Math.min(0.4, player.hurtT * 0.5);
  const g = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.32,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.75,
  );
  g.addColorStop(0, 'rgba(201, 79, 109, 0)');
  g.addColorStop(1, `rgba(201, 79, 109, ${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** The title screen: the game's name, its promise, and how to play. */
export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(10, 14, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('MOTHLIGHT', VIEW.width / 2, 190);
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Feed the flame. Survive the Hollow.', VIEW.width / 2, 240);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d9c9a3';
  const lines = [
    'Your lantern is your life: it lights the dark, and the dark comes to it.',
    'Gather wood, stone and berries by day. Catch glowmoths to feed the flame.',
    'Build campfires, torches and palisades — then hold the night until dawn.',
    'Survive 5 nights. Dawn of day 6 is yours.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW.width / 2, 300 + i * 28));
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('WASD move · Click to gather · Space to swing the lantern · 1–4 to build', VIEW.width / 2, 450);
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 26px Georgia, serif';
  const pulse = 0.65 + Math.sin(Date.now() / 350) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('— Click to begin —', VIEW.width / 2, 520);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#d9c9a3';
    ctx.fillText(`Best so far: survived ${best} night${best === 1 ? '' : 's'}`, VIEW.width / 2, 560);
  }
}

/** The pause screen. */
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 330);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to keep going · M to mute', VIEW.width / 2, 380);
}

/** The victory screen: dawn of day six. */
export function drawVictory(ctx, stats) {
  ctx.fillStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('DAWN OF DAY SIX', VIEW.width / 2, 250);
  ctx.fillStyle = '#4a3520';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('The Hollow lets you go. The flame never went out.', VIEW.width / 2, 300);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Gathered ${stats.gathered} · Built ${stats.built} · Shades turned back ${stats.repelled}`, VIEW.width / 2, 360);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.width / 2, 430);
}

/** The game-over screen: how far Wren got, and the offer to try again. */
export function drawGameOver(ctx, stats) {
  ctx.fillStyle = 'rgba(12, 8, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8e4ff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE DARK TAKES WREN', VIEW.width / 2, 250);
  ctx.fillStyle = '#d9c9e8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(`She held ${stats.nights} night${stats.nights === 1 ? '' : 's'} of the Hollow.`, VIEW.width / 2, 300);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Gathered ${stats.gathered} · Built ${stats.built} · Shades turned back ${stats.repelled}`, VIEW.width / 2, 360);
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW.width / 2, 430);
}
