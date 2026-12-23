import {
  buildGpuSprites,
  buildSocketSprites,
  buildSceneryLayer,
  drawPixelStar,
  drawPixelHeart,
  drawPixelCloud,
} from "./pixel-art.js";
import { sound } from "./sound.js";

// ============================================================================
// 配置与角色定义（统一遵循 pixel-ai-chan 64×64 side2 规范）
// ============================================================================
const MAX_GEMS = 3; // 3 槽孔：节奏轻快治愈，在 64×64 角色头顶比例最协调
const AUTO_SPAWN_INTERVAL_MS = 3800; // 每 3.8 秒在鼠标处自动生成一张闪光显卡
const MIN_GPU_SPACING = 44; // 显卡最小间隔（虚拟像素；2x 下约 88px）
const MAX_GPUS_ON_FIELD = 14;
const WARP_COUNTDOWN_SEC = 3;

const CHARACTER_CONFIGS = [
  {
    id: "gemini_chan",
    name: "Gemini 娘",
    url: "https://gemini.google.com",
    domain: "gemini.google.com",
    accent: "#8b7cf6",
    sparkle: "#d8c8ff",
    walkSrc: "assets/sprites/gemini_chan_walk_side2.png",
    idleSrc: "assets/sprites/gemini_chan_idle_side2.png",
    speed: 35,
  },
  {
    id: "claude_chan",
    name: "Claude 娘",
    url: "https://claude.ai",
    domain: "claude.ai",
    accent: "#e87a3e",
    sparkle: "#ffd4a8",
    walkSrc: "assets/sprites/claude_chan_walk_side2.png",
    idleSrc: "assets/sprites/claude_chan_idle_side2.png",
    speed: 33,
  },
  {
    id: "gpt_chan",
    name: "GPT 娘",
    url: "https://chatgpt.com",
    domain: "chatgpt.com",
    accent: "#58b89d",
    sparkle: "#d6fff2",
    walkSrc: "assets/sprites/gpt_chan_walk_side2.png",
    idleSrc: "assets/sprites/gpt_chan_idle_side2.png",
    speed: 34,
  },
];

// ============================================================================
// 状态与 DOM 引用
// ============================================================================
const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");

const warpBanner = document.getElementById("warpBanner");
const warpTitle = document.getElementById("warpTitle");
const warpCountdownEl = document.getElementById("warpCountdown");
const warpDomainEl = document.getElementById("warpDomain");
const warpGoBtn = document.getElementById("warpGoBtn");
const warpCancelBtn = document.getElementById("warpCancelBtn");
const soundBtn = document.getElementById("soundBtn");
const gpuHintEl = document.getElementById("gpuHint");

const gpuSprites = buildGpuSprites();
const socketSprites = buildSocketSprites();

const state = {
  scale: 2,
  vw: 480,
  vh: 300,
  horizonY: 74,
  scenery: null,
  clouds: [],
  characters: [],
  gpus: [],
  particles: [],
  ripples: [],
  floatingTexts: [],
  pointer: {
    vx: 0,
    vy: 0,
    active: false,
  },
  autoSpawnTimer: 1600, // 页面打开 1.6s 后先掉第一张，立刻有生机
  lastTs: 0,
  time: 0,
  ascension: null, // { char, remainingMs, lastSec, beamProgress }
  reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};

// ============================================================================
// 工具函数
// ============================================================================
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function getPlayBounds() {
  return {
    minX: 28,
    maxX: state.vw - 28,
    minY: state.horizonY + 26,
    maxY: state.vh - 18,
  };
}

function getGpuBounds() {
  return {
    minX: 24,
    maxX: state.vw - 24,
    minY: state.horizonY + 18,
    maxY: state.vh - 16,
  };
}

function updateCanvasMetrics() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // 桌面端 2x 整数倍（64×64 精灵 = 128×128，清晰可爱）；超窄屏自动退回 1x 或 2x
  state.scale = w < 460 ? 1 : 2;
  state.vw = Math.max(280, Math.ceil(w / state.scale));
  state.vh = Math.max(220, Math.ceil(h / state.scale));
  state.horizonY = clamp(Math.floor(state.vh * 0.25), 54, 108);

  canvas.width = state.vw;
  canvas.height = state.vh;
  canvas.style.width = `${state.vw * state.scale}px`;
  canvas.style.height = `${state.vh * state.scale}px`;
  ctx.imageSmoothingEnabled = false;

  state.scenery = buildSceneryLayer(state.vw, state.vh, state.horizonY);

  // 确保角色与显卡仍在合理范围内
  const pb = getPlayBounds();
  for (const ch of state.characters) {
    ch.x = clamp(ch.x, pb.minX, pb.maxX);
    ch.y = clamp(ch.y, pb.minY, pb.maxY);
  }
  const gb = getGpuBounds();
  for (const g of state.gpus) {
    g.x = clamp(g.x, gb.minX, gb.maxX);
    g.y = clamp(g.y, gb.minY, gb.maxY);
  }
}

function initClouds() {
  state.clouds = [
    { x: state.vw * 0.12, y: 14, speed: 3.2, scale: 1 },
    { x: state.vw * 0.45, y: 24, speed: 2.1, scale: 1 },
    { x: state.vw * 0.78, y: 12, speed: 2.8, scale: 1 },
  ];
}

// ============================================================================
// 粒子与反馈特效
// ============================================================================
function spawnSparkles(x, y, count, colors, speedRange = [18, 46]) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 12,
      gravity: 48,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
      size: Math.random() > 0.45 ? 2 : 1,
      color: colors[Math.floor(Math.random() * colors.length)],
      kind: "star",
    });
  }
}

function spawnHeart(x, y, color = "#ff7a90") {
  state.particles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 8,
    vy: -20,
    gravity: 0,
    life: 0.95,
    maxLife: 0.95,
    size: 1,
    color,
    kind: "heart",
  });
}

function spawnRipple(x, y, color = "#76b900", maxR = 18) {
  state.ripples.push({ x, y, r: 3, maxR, life: 0.45, maxLife: 0.45, color });
}

function spawnFloatingText(x, y, text, color = "#4a3728") {
  state.floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

// ============================================================================
// 显卡生成（带间距限制）
// ============================================================================
function canPlaceGpuAt(vx, vy) {
  for (const g of state.gpus) {
    if (dist(vx, vy, g.x, g.y) < MIN_GPU_SPACING) {
      return false;
    }
  }
  return true;
}

function trySpawnGpu(vx, vy, isManual = false) {
  if (state.ascension) return false;
  const gb = getGpuBounds();
  const x = clamp(Math.round(vx), gb.minX, gb.maxX);
  const y = clamp(Math.round(vy), gb.minY, gb.maxY);

  if (state.gpus.length >= MAX_GPUS_ON_FIELD) {
    if (isManual) {
      spawnFloatingText(x, y - 8, "显卡太多啦", "#6e4f35");
      sound.playTooClose();
    }
    return false;
  }

  if (!canPlaceGpuAt(x, y)) {
    if (isManual) {
      spawnRipple(x, y, "#e08a4b", 15);
      spawnFloatingText(x, y - 8, "间隔太近啦", "#8c4f2b");
      sound.playTooClose();
    }
    return false;
  }

  state.gpus.push({
    id: Math.random().toString(36).slice(2),
    x,
    y,
    spawnAge: 0,
    bobPhase: Math.random() * Math.PI * 2,
    sparkleTimer: 0.15,
  });

  spawnRipple(x, y + 3, "#76b900", 16);
  spawnSparkles(x, y - 4, isManual ? 7 : 5, ["#ffe066", "#a8f02c", "#ffffff"], [14, 34]);
  if (isManual) {
    sound.playDrop();
    if (gpuHintEl) gpuHintEl.classList.add("fade-soft");
  }
  return true;
}

// ============================================================================
// AI 娘状态与行为
// ============================================================================
function pickWanderTarget(ch) {
  const pb = getPlayBounds();
  // 在当前点附近舒适范围内选一个新漫步点
  const tx = clamp(ch.x + (Math.random() - 0.5) * 140, pb.minX, pb.maxX);
  const ty = clamp(ch.y + (Math.random() - 0.5) * 70, pb.minY, pb.maxY);
  ch.targetX = tx;
  ch.targetY = ty;
  ch.mode = "wander";
  ch.modeTimer = 2.4 + Math.random() * 2.8;
}

function findBestGpuFor(ch) {
  if (state.gpus.length === 0) return null;
  let best = null;
  let bestScore = Infinity;
  for (const g of state.gpus) {
    const d = dist(ch.x, ch.y, g.x, g.y);
    // 如果别的 AI 娘已经离这张显卡很近，稍微提高一点代价，鼓励自然分头去吃
    let penalty = 0;
    for (const other of state.characters) {
      if (other !== ch && other.chaseGpuId === g.id) {
        penalty += 38;
      }
    }
    const score = d + penalty;
    if (score < bestScore) {
      bestScore = score;
      best = g;
    }
  }
  return best;
}

function startAscension(ch) {
  state.ascension = {
    char: ch,
    remainingMs: WARP_COUNTDOWN_SEC * 1000,
    lastSec: WARP_COUNTDOWN_SEC,
    elapsed: 0,
  };
  ch.mode = "ascend";
  ch.anim = "idle";
  ch.hopTimer = 0;

  for (const other of state.characters) {
    if (other !== ch) {
      other.mode = "watch";
      other.anim = "idle";
      other.facing = ch.x >= other.x ? 0 : 1;
    }
  }

  sound.playAscend();
  spawnSparkles(ch.x, ch.y - 26, 20, [ch.accent, ch.sparkle, "#ffe066", "#a8f02c", "#ffffff"], [26, 72]);

  // 展示跳转横幅
  warpTitle.textContent = `${ch.name} 算力满格！`;
  warpDomainEl.textContent = ch.domain;
  warpCountdownEl.textContent = String(WARP_COUNTDOWN_SEC);
  warpBanner.style.setProperty("--warp-accent", ch.accent);
  warpBanner.hidden = false;
  warpBanner.classList.add("show");
}

function cancelAscension() {
  if (state.ascension) {
    const ch = state.ascension.char;
    ch.gems = 0;
    ch.gemPopTimers = [0, 0, 0];
    state.ascension = null;
  }

  for (const c of state.characters) {
    if (c.gems >= MAX_GEMS) {
      c.gems = 0;
      c.gemPopTimers = [0, 0, 0];
    }
    c.mode = "idle";
    c.modeTimer = 0.8 + Math.random();
  }

  warpBanner.classList.remove("show");
  warpBanner.hidden = true;
}

function executeWarp() {
  if (!state.ascension) return;
  const targetUrl = state.ascension.char.url;
  const ch = state.ascension.char;
  ch.gems = 0;
  ch.gemPopTimers = [0, 0, 0];
  state.ascension = null;
  warpBanner.classList.remove("show");
  warpBanner.hidden = true;
  window.location.href = targetUrl;
}

// ============================================================================
// 主循环：更新
// ============================================================================
function update(dt) {
  state.time += dt;

  // 1. 飘动云朵
  for (const c of state.clouds) {
    c.x += c.speed * dt;
    if (c.x > state.vw + 30) {
      c.x = -36;
      c.y = 10 + Math.random() * Math.max(8, state.horizonY - 34);
    }
  }

  // 2. 自动在鼠标位置生成英伟达显卡
  if (!state.ascension) {
    state.autoSpawnTimer -= dt * 1000;
    if (state.autoSpawnTimer <= 0) {
      state.autoSpawnTimer = AUTO_SPAWN_INTERVAL_MS;
      const gb = getGpuBounds();
      if (state.pointer.active) {
        // 在鼠标当前位置放置（若刚好太近，小范围轻偏移尝试一次，保证柔和自然）
        if (!trySpawnGpu(state.pointer.vx, state.pointer.vy, false)) {
          const angle = Math.random() * Math.PI * 2;
          trySpawnGpu(
            state.pointer.vx + Math.cos(angle) * (MIN_GPU_SPACING + 4),
            state.pointer.vy + Math.sin(angle) * (MIN_GPU_SPACING * 0.7),
            false
          );
        }
      } else {
        // 鼠标未移动时，在草地中央偏柔和位置自然掉落一张
        const rx = gb.minX + 24 + Math.random() * Math.max(20, gb.maxX - gb.minX - 48);
        const ry = gb.minY + 12 + Math.random() * Math.max(20, gb.maxY - gb.minY - 24);
        trySpawnGpu(rx, ry, false);
      }
    }
  }

  // 3. 更新显卡闪光动画
  for (const g of state.gpus) {
    g.spawnAge += dt;
    g.bobPhase += dt * 3.2;
    g.sparkleTimer -= dt;
    if (g.sparkleTimer <= 0) {
      g.sparkleTimer = 0.42 + Math.random() * 0.45;
      state.particles.push({
        x: g.x + (Math.random() - 0.5) * 24,
        y: g.y - 6 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 6,
        vy: -10 - Math.random() * 8,
        gravity: 0,
        life: 0.55,
        maxLife: 0.55,
        size: Math.random() > 0.5 ? 2 : 1,
        color: Math.random() > 0.35 ? "#ffe97f" : "#c8ff59",
        kind: "star",
      });
    }
  }

  // 4. 槽孔全满后的升天特效与倒计时
  if (state.ascension) {
    const asc = state.ascension;
    asc.elapsed += dt;
    asc.remainingMs -= dt * 1000;

    // 持续冒出金色与主题色上升星粒
    if (Math.random() < dt * 18) {
      const ch = asc.char;
      state.particles.push({
        x: ch.x + (Math.random() - 0.5) * 34,
        y: ch.y - Math.random() * 14,
        vx: (Math.random() - 0.5) * 10,
        vy: -32 - Math.random() * 28,
        gravity: 0,
        life: 0.75,
        maxLife: 0.75,
        size: Math.random() > 0.4 ? 2 : 1,
        color: Math.random() > 0.45 ? "#ffe066" : ch.sparkle,
        kind: "star",
      });
    }

    const secLeft = Math.max(0, Math.ceil(asc.remainingMs / 1000));
    if (secLeft !== asc.lastSec) {
      asc.lastSec = secLeft;
      warpCountdownEl.textContent = String(secLeft);
      if (secLeft > 0) sound.playTick();
    }

    if (asc.remainingMs <= 0) {
      executeWarp();
      return;
    }
  }

  // 5. 更新每个 AI 娘的移动、动画与吃显卡逻辑
  const pb = getPlayBounds();
  for (const ch of state.characters) {
    // 槽孔弹跳动画计时
    for (let i = 0; i < MAX_GEMS; i++) {
      if (ch.gemPopTimers[i] > 0) {
        ch.gemPopTimers[i] = Math.max(0, ch.gemPopTimers[i] - dt);
      }
    }

    if (ch.hopTimer > 0) {
      ch.hopTimer = Math.max(0, ch.hopTimer - dt);
    }

    if (ch.mode === "ascend") {
      // 欢快原地小跳
      ch.anim = "idle";
    } else if (ch.mode === "watch") {
      ch.anim = "idle";
    } else {
      // 检查是否有可吃的显卡
      const targetGpu = findBestGpuFor(ch);
      if (targetGpu) {
        ch.mode = "chase";
        ch.chaseGpuId = targetGpu.id;
        const dx = targetGpu.x - ch.x;
        const dy = targetGpu.y - ch.y;
        const d = Math.hypot(dx, dy);

        if (d <= 12) {
          // 吃掉显卡！
          const idx = state.gpus.findIndex((g) => g.id === targetGpu.id);
          if (idx !== -1) {
            state.gpus.splice(idx, 1);
            ch.gems = Math.min(MAX_GEMS, ch.gems + 1);
            ch.gemPopTimers[ch.gems - 1] = 0.45;
            ch.hopTimer = 0.36;
            ch.chaseGpuId = null;

            spawnHeart(ch.x, ch.y - 46, "#ff7a90");
            spawnSparkles(
              targetGpu.x,
              targetGpu.y - 4,
              11,
              ["#76b900", "#c8ff4d", "#ffe066", ch.sparkle],
              [18, 48]
            );
            sound.playEat(ch.gems);

            if (ch.gems >= MAX_GEMS) {
              startAscension(ch);
            } else {
              ch.mode = "idle";
              ch.modeTimer = 0.55;
            }
          }
        } else {
          const step = ch.speed * 1.28 * dt;
          ch.x += (dx / d) * Math.min(step, d);
          ch.y += (dy / d) * Math.min(step, d);
          ch.facing = dx >= 0 ? 0 : 1;
          ch.anim = "walk";
        }
      } else {
        ch.chaseGpuId = null;
        ch.modeTimer -= dt;
        if (ch.mode === "wander") {
          const dx = ch.targetX - ch.x;
          const dy = ch.targetY - ch.y;
          const d = Math.hypot(dx, dy);
          if (d < 4 || ch.modeTimer <= 0) {
            ch.mode = "idle";
            ch.modeTimer = 1.4 + Math.random() * 2.2;
            ch.anim = "idle";
          } else {
            const step = ch.speed * dt;
            ch.x += (dx / d) * Math.min(step, d);
            ch.y += (dy / d) * Math.min(step, d);
            if (Math.abs(dx) > 1) ch.facing = dx >= 0 ? 0 : 1;
            ch.anim = "walk";
          }
        } else {
          ch.anim = "idle";
          if (ch.modeTimer <= 0) {
            pickWanderTarget(ch);
          }
        }
      }

      // 角色之间温和排斥，避免完全重叠
      for (const other of state.characters) {
        if (other === ch) continue;
        const ox = ch.x - other.x;
        const oy = ch.y - other.y;
        const od = Math.hypot(ox, oy);
        if (od > 0.01 && od < 32) {
          const push = (32 - od) * 1.8 * dt;
          ch.x += (ox / od) * push;
          ch.y += (oy / od) * push * 0.7;
        }
      }

      ch.x = clamp(ch.x, pb.minX, pb.maxX);
      ch.y = clamp(ch.y, pb.minY, pb.maxY);
    }

    // 帧动画推进（严格遵循 pixel-ai-chan 推荐帧率：walk 180ms / idle 220ms）
    const frameDur = ch.anim === "walk" ? 180 : 220;
    ch.frameAcc += dt * 1000;
    if (ch.frameAcc >= frameDur) {
      ch.frameAcc %= frameDur;
      ch.frame = (ch.frame + 1) % 4;
    }
  }

  // 6. 更新粒子、波纹、微提示
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const r = state.ripples[i];
    r.life -= dt;
    if (r.life <= 0) {
      state.ripples.splice(i, 1);
      continue;
    }
    const t = 1 - r.life / r.maxLife;
    r.r = 3 + t * r.maxR;
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const f = state.floatingTexts[i];
    f.life -= dt;
    f.y -= 14 * dt;
    if (f.life <= 0) state.floatingTexts.splice(i, 1);
  }
}

// ============================================================================
// 主循环：绘制
// ============================================================================
function drawGemSockets(ch, drawX, drawY) {
  // 3 个 9x9 槽孔，间隔 2px，总宽 31px，正好居中悬停在 64x64 角色头顶上方
  const slotW = 9;
  const gap = 2;
  const totalW = MAX_GEMS * slotW + (MAX_GEMS - 1) * gap;
  const startX = Math.round(drawX - totalW / 2);
  const baseY = Math.round(drawY - 65);
  const glintFrame = Math.floor(state.time * 3) % 2;

  // 轻微连接底托（像素细木/古铜横杠，让三个槽孔更像游戏里的装备宝石栏）
  ctx.fillStyle = "rgba(61, 44, 30, 0.35)";
  ctx.fillRect(startX + 2, baseY + 4, totalW - 4, 2);

  for (let i = 0; i < MAX_GEMS; i++) {
    const sx = startX + i * (slotW + gap);
    let sy = baseY;
    // 刚镶入宝石时的弹性小跳
    if (ch.gemPopTimers[i] > 0) {
      const t = ch.gemPopTimers[i] / 0.45;
      sy -= Math.round(Math.sin(t * Math.PI) * 5);
    }

    if (i < ch.gems) {
      ctx.drawImage(socketSprites.filled[glintFrame], sx, sy);
    } else {
      ctx.drawImage(socketSprites.empty, sx, sy);
    }
  }
}

function drawAscensionBack(ch, elapsed) {
  const pulse = Math.sin(elapsed * 8) * 2;
  // 脚下像素魔法阵光环
  ctx.save();
  ctx.strokeStyle = ch.accent;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.ellipse(Math.round(ch.x), Math.round(ch.y - 2), 24 + pulse, 8 + pulse * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#ffe066";
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(Math.round(ch.x), Math.round(ch.y - 2), 16 - pulse * 0.5, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 柔和像素光柱（从草地直冲晴空）
  const beamW = Math.round(28 + Math.sin(elapsed * 10) * 3);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#ffe985";
  ctx.fillRect(Math.round(ch.x - beamW / 2), 0, beamW, Math.round(ch.y));
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = ch.sparkle;
  ctx.fillRect(Math.round(ch.x - beamW / 4), 0, Math.round(beamW / 2), Math.round(ch.y));
  ctx.restore();
}

function drawGpu(g) {
  const bob = Math.round(Math.sin(g.bobPhase) * 1.6);
  const popScale = g.spawnAge < 0.16 ? 0.65 + (g.spawnAge / 0.16) * 0.35 : 1;
  const frame = Math.floor(state.time * 6) % 2;
  const spr = gpuSprites[frame];

  // 地面软影
  ctx.fillStyle = "rgba(68, 92, 52, 0.28)";
  ctx.fillRect(Math.round(g.x - 10), Math.round(g.y + 1), 20, 3);
  ctx.fillRect(Math.round(g.x - 8), Math.round(g.y), 16, 5);

  // 显卡本体
  const dw = Math.round(spr.width * popScale);
  const dh = Math.round(spr.height * popScale);
  const dx = Math.round(g.x - dw / 2);
  const dy = Math.round(g.y - dh + 1 + bob);
  ctx.drawImage(spr, dx, dy, dw, dh);

  // 右上角周期性像素星芒
  const starPulse = Math.floor(state.time * 4 + g.bobPhase) % 3;
  if (starPulse === 0) {
    drawPixelStar(ctx, dx + dw - 2, dy + 1, 2, "#fff9b0");
  } else if (starPulse === 1) {
    drawPixelStar(ctx, dx + 2, dy + 3, 1, "#d8ff66");
  }
}

function drawCharacter(ch) {
  const sheet = ch.anim === "walk" ? ch.walkImg : ch.idleImg;
  if (!sheet) return;

  // 脚底地面影子（pixel-ai-chan 脚底固定对齐 y1 = 59）
  ctx.fillStyle = "rgba(56, 78, 42, 0.3)";
  ctx.fillRect(Math.round(ch.x - 12), Math.round(ch.y - 2), 24, 4);
  ctx.fillRect(Math.round(ch.x - 9), Math.round(ch.y - 3), 18, 6);

  // 吃显卡小跳 or 满槽庆祝跳动
  let hopOffset = 0;
  if (ch.mode === "ascend") {
    hopOffset = Math.round(Math.abs(Math.sin(state.time * 9)) * 7);
  } else if (ch.hopTimer > 0) {
    hopOffset = Math.round(Math.sin((ch.hopTimer / 0.36) * Math.PI) * 8);
  }

  const drawX = Math.round(ch.x - 32);
  const drawY = Math.round(ch.y - 59 - hopOffset);

  ctx.drawImage(sheet, ch.frame * 64, ch.facing * 64, 64, 64, drawX, drawY, 64, 64);

  // 头顶三颗宝石槽孔
  drawGemSockets(ch, ch.x, ch.y - hopOffset);

  // 脚下极简柔和名字标签（仅在鼠标靠近角色或满槽时清晰浮现，平时保持极简干净）
  const pointerDist = state.pointer.active ? dist(state.pointer.vx, state.pointer.vy, ch.x, ch.y - 24) : 999;
  if (pointerDist < 34 || ch.mode === "ascend") {
    ctx.save();
    ctx.font = "bold 7px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(74, 55, 40, 0.85)";
    ctx.fillText(ch.name, Math.round(ch.x), Math.round(ch.y + 10));
    ctx.restore();
  }
}

function render() {
  ctx.imageSmoothingEnabled = false;

  // 1. 静态草地与天空背景
  if (state.scenery) {
    ctx.drawImage(state.scenery, 0, 0);
  }

  // 2. 飘动的像素云
  for (const c of state.clouds) {
    drawPixelCloud(ctx, c.x, c.y, c.scale);
  }

  // 3. 地面波纹
  for (const r of state.ripples) {
    ctx.save();
    ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1) * 0.7;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(Math.round(r.x), Math.round(r.y), r.r, r.r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. 满槽光柱（在角色背后）
  if (state.ascension) {
    drawAscensionBack(state.ascension.char, state.ascension.elapsed);
  }

  // 5. 按 Y 坐标深度排序渲染所有显卡与 AI 娘
  const drawables = [];
  for (const g of state.gpus) {
    drawables.push({ y: g.y, draw: () => drawGpu(g) });
  }
  for (const ch of state.characters) {
    drawables.push({ y: ch.y, draw: () => drawCharacter(ch) });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) {
    item.draw();
  }

  // 6. 粒子（星芒 & 小红心）
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === "heart") {
      drawPixelHeart(ctx, p.x, p.y, p.color);
    } else {
      drawPixelStar(ctx, p.x, p.y, p.size, p.color);
    }
    ctx.restore();
  }

  // 7. 柔和微提示文字（如“间隔太近啦”）
  for (const f of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.font = "bold 7px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fffdf6";
    ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    ctx.restore();
  }
}

function loop(ts) {
  if (!state.lastTs) state.lastTs = ts;
  const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
  state.lastTs = ts;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ============================================================================
// 事件绑定与初始化
// ============================================================================
function screenToVirtual(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    vx: (clientX - rect.left) / state.scale,
    vy: (clientY - rect.top) / state.scale,
  };
}

canvas.addEventListener("pointermove", (e) => {
  const pt = screenToVirtual(e.clientX, e.clientY);
  state.pointer.vx = pt.vx;
  state.pointer.vy = pt.vy;
  state.pointer.active = true;
});

canvas.addEventListener("pointerleave", () => {
  state.pointer.active = false;
});

canvas.addEventListener("pointerdown", (e) => {
  // 仅响应鼠标左键或触摸
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const pt = screenToVirtual(e.clientX, e.clientY);
  state.pointer.vx = pt.vx;
  state.pointer.vy = pt.vy;
  state.pointer.active = true;
  trySpawnGpu(pt.vx, pt.vy, true);
});

warpCancelBtn.addEventListener("click", cancelAscension);
warpGoBtn.addEventListener("click", executeWarp);

soundBtn.addEventListener("click", () => {
  const muted = sound.toggleMute();
  soundBtn.setAttribute("aria-pressed", String(!muted));
  soundBtn.title = muted ? "开启像素音效" : "静音";
  soundBtn.querySelector(".sound-icon").textContent = muted ? "×" : "♪";
});

window.addEventListener("resize", updateCanvasMetrics);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) cancelAscension();
});

async function init() {
  updateCanvasMetrics();
  initClouds();

  const pb = getPlayBounds();
  const spanX = pb.maxX - pb.minX;
  const midY = (pb.minY + pb.maxY) * 0.56;

  const loaded = await Promise.all(
    CHARACTER_CONFIGS.map(async (cfg, idx) => {
      const [walkImg, idleImg] = await Promise.all([
        loadImage(cfg.walkSrc),
        loadImage(cfg.idleSrc),
      ]);
      const startX = pb.minX + spanX * (0.24 + idx * 0.26);
      const startY = midY + (idx % 2 === 0 ? -12 : 14);
      return {
        ...cfg,
        walkImg,
        idleImg,
        x: startX,
        y: startY,
        targetX: startX,
        targetY: startY,
        facing: idx === 2 ? 1 : 0,
        anim: "walk",
        frame: idx % 4,
        frameAcc: 0,
        mode: "wander",
        modeTimer: 1.2 + idx * 0.6,
        chaseGpuId: null,
        gems: 0,
        gemPopTimers: [0, 0, 0],
        hopTimer: 0,
      };
    })
  );

  state.characters = loaded;
  for (const ch of state.characters) {
    pickWanderTarget(ch);
  }

  requestAnimationFrame(loop);
}

init();
