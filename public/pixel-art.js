// 像素风素材绘制模块（英伟达显卡、宝石槽孔、草地景物与粒子）
// 所有元素均按 1:1 虚拟像素绘制，由主画布整数倍无损放大渲染

export function createOffscreen(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

/**
 * 绘制像素风英伟达显卡 (28x17 虚拟像素)，返回 2 帧用于风扇微转与绿灯呼吸
 */
export function buildGpuSprites() {
  return [0, 1].map((frame) => {
    const { canvas, ctx } = createOffscreen(28, 17);

    // 外轮廓（深炭黑）
    px(ctx, 2, 1, "#1e2229", 24, 1);
    px(ctx, 2, 13, "#1e2229", 24, 1);
    px(ctx, 1, 2, "#1e2229", 1, 11);
    px(ctx, 26, 2, "#1e2229", 1, 11);

    // 左侧金属 I/O 挡板
    px(ctx, 0, 2, "#1e2229", 1, 12);
    px(ctx, 1, 3, "#aeb7c4", 1, 9);
    px(ctx, 1, 13, "#7c8594", 1, 2);
    px(ctx, 0, 14, "#1e2229", 2, 1);

    // 显卡主体外壳（Founders Edition 钛灰金属质感）
    px(ctx, 2, 2, "#464d59", 24, 11);
    // 顶部高光棱线
    px(ctx, 2, 2, "#788294", 24, 1);
    px(ctx, 3, 3, "#5a6373", 22, 1);
    // 底部阴影
    px(ctx, 2, 12, "#2c313a", 24, 1);
    // 银色 X 装饰边框感
    px(ctx, 13, 3, "#8f99ab", 2, 9);
    px(ctx, 13, 4, "#323842", 2, 7);

    // 英伟达标志性发光绿条（GeForce RTX 呼吸灯）
    const ledBright = frame === 0 ? "#8ef000" : "#76b900";
    const ledGlow = frame === 0 ? "#d9ff66" : "#a8f02c";
    px(ctx, 9, 2, ledBright, 10, 1);
    px(ctx, 11, 2, ledGlow, 6, 1);
    // 中间 NVIDIA 绿色小徽标
    px(ctx, 13, 6, ledBright, 2, 3);
    px(ctx, 13, 7, ledGlow, 1, 1);

    // 双风扇（左风扇中心 x=7,y=7；右风扇中心 x=20,y=7）
    const fanCenters = [7, 20];
    for (const cx of fanCenters) {
      // 风扇凹槽底色
      px(ctx, cx - 3, 4, "#232730", 7, 7);
      px(ctx, cx - 4, 5, "#232730", 9, 5);
      // 金属圆环边缘
      px(ctx, cx - 2, 4, "#677080", 5, 1);
      px(ctx, cx - 2, 10, "#373d48", 5, 1);
      px(ctx, cx - 3, 5, "#596270", 1, 5);
      px(ctx, cx + 3, 5, "#373d48", 1, 5);

      // 扇叶（两帧交替产生旋转感）
      if (frame === 0) {
        px(ctx, cx, 5, "#8792a3", 1, 5);
        px(ctx, cx - 2, 7, "#8792a3", 5, 1);
        px(ctx, cx - 1, 6, "#5d6675", 1, 1);
        px(ctx, cx + 1, 8, "#5d6675", 1, 1);
      } else {
        px(ctx, cx - 2, 5, "#8792a3", 1, 1);
        px(ctx, cx - 1, 6, "#8792a3", 1, 1);
        px(ctx, cx + 1, 8, "#8792a3", 1, 1);
        px(ctx, cx + 2, 9, "#8792a3", 1, 1);
        px(ctx, cx + 2, 5, "#8792a3", 1, 1);
        px(ctx, cx + 1, 6, "#8792a3", 1, 1);
        px(ctx, cx - 1, 8, "#8792a3", 1, 1);
        px(ctx, cx - 2, 9, "#8792a3", 1, 1);
      }
      // 风扇中心轴心（微绿点缀）
      px(ctx, cx, 7, "#76b900", 1, 1);
    }

    // 底部 PCIe 金手指
    px(ctx, 5, 14, "#1e2229", 14, 2);
    for (let gx = 6; gx <= 17; gx += 2) {
      px(ctx, gx, 14, "#f4c542", 1, 2);
      px(ctx, gx + 1, 14, "#b8841c", 1, 1);
    }
    // 金手指缺口
    px(ctx, 10, 14, "#1e2229", 1, 2);

    return canvas;
  });
}

/**
 * 绘制宝石槽孔（空槽 & 镶嵌发光宝石）9x9 虚拟像素
 * 像经典像素 RPG 装备上的宝石插槽
 */
export function buildSocketSprites() {
  // 空槽孔：古铜/石质八角镶座 + 内凹阴影
  const empty = createOffscreen(9, 9);
  const ec = empty.ctx;
  // 外框（深褐轮廓）
  px(ec, 2, 0, "#3d2c1e", 5, 1);
  px(ec, 1, 1, "#3d2c1e", 1, 1);
  px(ec, 7, 1, "#3d2c1e", 1, 1);
  px(ec, 0, 2, "#3d2c1e", 1, 5);
  px(ec, 8, 2, "#3d2c1e", 1, 5);
  px(ec, 1, 7, "#3d2c1e", 1, 1);
  px(ec, 7, 7, "#3d2c1e", 1, 1);
  px(ec, 2, 8, "#3d2c1e", 5, 1);

  // 镶座金属边（暖古铜）
  px(ec, 2, 1, "#c7a97b", 5, 1);
  px(ec, 1, 2, "#c7a97b", 1, 5);
  px(ec, 7, 2, "#8c6d46", 1, 5);
  px(ec, 2, 7, "#8c6d46", 5, 1);

  // 凹槽内部（深色空洞）
  px(ec, 2, 2, "#2f2620", 5, 5);
  px(ec, 3, 3, "#43362d", 3, 3);
  px(ec, 3, 5, "#524338", 3, 1);

  // 满槽：镶嵌进一颗发光的英伟达翡翠算力宝石（2 帧微闪）
  const filledFrames = [0, 1].map((frame) => {
    const f = createOffscreen(9, 9);
    const fc = f.ctx;

    // 外框（暖金边）
    px(fc, 2, 0, "#3d2c1e", 5, 1);
    px(fc, 1, 1, "#3d2c1e", 1, 1);
    px(fc, 7, 1, "#3d2c1e", 1, 1);
    px(fc, 0, 2, "#3d2c1e", 1, 5);
    px(fc, 8, 2, "#3d2c1e", 1, 5);
    px(fc, 1, 7, "#3d2c1e", 1, 1);
    px(fc, 7, 7, "#3d2c1e", 1, 1);
    px(fc, 2, 8, "#3d2c1e", 5, 1);

    // 亮金镶座
    px(fc, 2, 1, "#ffe066", 5, 1);
    px(fc, 1, 2, "#ffd13b", 1, 5);
    px(fc, 7, 2, "#c98e27", 1, 5);
    px(fc, 2, 7, "#c98e27", 5, 1);

    // 翡翠宝石切面
    px(fc, 2, 2, "#4a8a00", 5, 5);
    px(fc, 2, 2, "#76b900", 4, 4);
    px(fc, 3, 3, "#a8f02c", 3, 3);
    // 左上高光点
    px(fc, 3, 3, "#ffffff", 1, 1);
    px(fc, 4, 3, frame === 0 ? "#e8ff99" : "#ffffff", 1, 1);
    px(fc, 3, 4, "#d4ff66", 1, 1);
    // 右下深绿切面
    px(fc, 5, 5, "#3b7000", 2, 2);

    return f.canvas;
  });

  return {
    empty: empty.canvas,
    filled: filledFrames,
  };
}

/**
 * 绘制像素十字星闪光
 */
export function drawPixelStar(ctx, x, y, size, color) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.fillStyle = color;
  if (size <= 1) {
    ctx.fillRect(ix, iy, 1, 1);
    return;
  }
  ctx.fillRect(ix, iy - size, 1, size * 2 + 1);
  ctx.fillRect(ix - size, iy, size * 2 + 1, 1);
  if (size >= 2) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ix, iy, 1, 1);
  }
}

/**
 * 绘制像素小红心（吃显卡/治愈互动时飘出）
 */
export function drawPixelHeart(ctx, x, y, color = "#ff7a90") {
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(ix - 2, iy - 1, 2, 2);
  ctx.fillRect(ix + 1, iy - 1, 2, 2);
  ctx.fillRect(ix - 2, iy, 5, 2);
  ctx.fillRect(ix - 1, iy + 2, 3, 1);
  ctx.fillRect(ix, iy + 3, 1, 1);
  ctx.fillStyle = "#ffd6de";
  ctx.fillRect(ix - 1, iy - 1, 1, 1);
}

/**
 * 绘制治愈系像素云朵
 */
export function drawPixelCloud(ctx, x, y, scale = 1) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const s = scale;
  // 云底淡蓝阴影
  ctx.fillStyle = "#dceef7";
  ctx.fillRect(ix + 2 * s, iy + 6 * s, 22 * s, 3 * s);
  // 云体暖白
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(ix + 1 * s, iy + 4 * s, 24 * s, 4 * s);
  ctx.fillRect(ix + 4 * s, iy + 2 * s, 16 * s, 3 * s);
  ctx.fillRect(ix + 7 * s, iy + 0 * s, 9 * s, 3 * s);
  ctx.fillRect(ix + 15 * s, iy + 1 * s, 6 * s, 3 * s);
}

/**
 * 生成静态像素草地背景层（仅在窗口尺寸变化时重绘，保持高帧率）
 */
export function buildSceneryLayer(vw, vh, horizonY) {
  const { canvas, ctx } = createOffscreen(vw, vh);

  // 1. 天空渐变色带（像素阶梯式柔和过渡，模拟清澈晴空）
  const skyBands = [
    { ratio: 0.0, color: "#9ad0e8" },
    { ratio: 0.28, color: "#b3dff0" },
    { ratio: 0.56, color: "#d1eef5" },
    { ratio: 0.8, color: "#eef6df" },
    { ratio: 0.92, color: "#fcf4d9" },
  ];
  for (let i = 0; i < skyBands.length; i++) {
    const y0 = Math.floor(skyBands[i].ratio * horizonY);
    const y1 = i + 1 < skyBands.length ? Math.floor(skyBands[i + 1].ratio * horizonY) : horizonY;
    ctx.fillStyle = skyBands[i].color;
    ctx.fillRect(0, y0, vw, Math.max(1, y1 - y0));
  }

  // 2. 远处柔和山丘（两层低饱和青绿山脊）
  ctx.fillStyle = "#b5d9a8";
  for (let x = 0; x < vw; x++) {
    const h1 = Math.round(Math.sin(x * 0.018 + 0.6) * 6 + Math.sin(x * 0.042) * 3 + 9);
    ctx.fillRect(x, horizonY - h1, 1, h1);
  }
  ctx.fillStyle = "#9ec98f";
  for (let x = 0; x < vw; x++) {
    const h2 = Math.round(Math.sin(x * 0.025 + 2.5) * 4 + Math.cos(x * 0.05) * 2 + 5);
    ctx.fillRect(x, horizonY - h2, 1, h2);
  }

  // 3. 草地底色（温暖治愈的嫩草绿）
  ctx.fillStyle = "#c3e09f";
  ctx.fillRect(0, horizonY, vw, vh - horizonY);

  // 草地柔和横条光影（阳光洒下的层次感）
  const grassH = vh - horizonY;
  ctx.fillStyle = "#b7d891";
  ctx.fillRect(0, horizonY, vw, Math.max(8, Math.floor(grassH * 0.14)));
  ctx.fillStyle = "#cde6aa";
  ctx.fillRect(0, horizonY + Math.floor(grassH * 0.28), vw, Math.floor(grassH * 0.22));
  ctx.fillStyle = "#b5d68e";
  ctx.fillRect(0, vh - Math.max(12, Math.floor(grassH * 0.14)), vw, Math.max(12, Math.floor(grassH * 0.14)));

  // 4. 地平线处的木头矮栅栏（治愈牧场感）
  const fenceY = horizonY - 5;
  ctx.fillStyle = "#d9b991";
  ctx.fillRect(0, fenceY + 2, vw, 2);
  ctx.fillRect(0, fenceY + 6, vw, 2);
  ctx.fillStyle = "#9c7651";
  ctx.fillRect(0, fenceY + 4, vw, 1);
  ctx.fillRect(0, fenceY + 8, vw, 1);

  for (let x = 8; x < vw; x += 26) {
    ctx.fillStyle = "#6e4f35";
    ctx.fillRect(x - 1, fenceY - 1, 5, 11);
    ctx.fillStyle = "#e6caa4";
    ctx.fillRect(x, fenceY, 3, 9);
    ctx.fillStyle = "#c49e72";
    ctx.fillRect(x + 2, fenceY, 1, 9);
  }

  // 5. 蜿蜒的暖沙石小径（从左下轻柔弯向中右）
  const pathCenterY = horizonY + Math.floor(grassH * 0.52);
  for (let x = 0; x < vw; x++) {
    const wave = Math.round(Math.sin(x * 0.014) * Math.min(18, grassH * 0.12));
    const py = pathCenterY + wave;
    const halfW = 11 + Math.round(Math.sin(x * 0.03) * 1.5);
    // 小径外缘柔边
    ctx.fillStyle = "#d8d6a3";
    ctx.fillRect(x, py - halfW - 1, 1, halfW * 2 + 2);
    // 暖沙底色
    ctx.fillStyle = "#ead9b7";
    ctx.fillRect(x, py - halfW, 1, halfW * 2);
    // 中央明亮沙色
    ctx.fillStyle = "#f2e5c9";
    ctx.fillRect(x, py - halfW + 3, 1, Math.max(2, halfW * 2 - 6));
  }

  // 小径上点缀几颗圆润小石子
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < Math.floor(vw / 16); i++) {
    const x = Math.floor(rand() * vw);
    const wave = Math.round(Math.sin(x * 0.014) * Math.min(18, grassH * 0.12));
    const y = pathCenterY + wave + Math.floor((rand() - 0.5) * 16);
    ctx.fillStyle = rand() > 0.5 ? "#d8c49e" : "#fbf4e4";
    ctx.fillRect(x, y, 2, 1);
  }

  // 6. 草地上的小草丛与小野花（雏菊、黄花、薰衣草小点）
  const flowerColors = ["#fffaf0", "#ffe169", "#f8b4c4", "#cbb8ff"];
  const decoCount = Math.floor((vw * grassH) / 1400);
  for (let i = 0; i < decoCount; i++) {
    const x = Math.floor(rand() * (vw - 8)) + 4;
    const y = horizonY + 10 + Math.floor(rand() * (grassH - 18));
    // 避开小径正中央
    const wave = Math.round(Math.sin(x * 0.014) * Math.min(18, grassH * 0.12));
    if (Math.abs(y - (pathCenterY + wave)) < 14) continue;

    if (rand() < 0.65) {
      // 小草叶
      ctx.fillStyle = "#94bf6d";
      ctx.fillRect(x, y, 1, 3);
      ctx.fillRect(x + 2, y + 1, 1, 2);
      ctx.fillRect(x - 1, y + 1, 1, 2);
    } else {
      // 小野花
      const col = flowerColors[Math.floor(rand() * flowerColors.length)];
      ctx.fillStyle = "#7ba858";
      ctx.fillRect(x, y + 2, 1, 2);
      ctx.fillStyle = col;
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // 7. 栅栏边点缀几丛圆润灌木
  const bushCount = Math.max(4, Math.floor(vw / 110));
  for (let i = 0; i < bushCount; i++) {
    const bx = Math.floor(((i + 0.35 + rand() * 0.3) / bushCount) * vw);
    const by = horizonY + 1;
    // 深绿底
    ctx.fillStyle = "#6b9952";
    ctx.fillRect(bx - 7, by - 2, 15, 6);
    ctx.fillRect(bx - 5, by - 5, 11, 4);
    // 亮绿顶
    ctx.fillStyle = "#8bc267";
    ctx.fillRect(bx - 6, by - 3, 12, 4);
    ctx.fillRect(bx - 4, by - 5, 8, 3);
    // 顶部阳光高光
    ctx.fillStyle = "#b0db84";
    ctx.fillRect(bx - 3, by - 5, 5, 1);
    // 小浆果/花朵
    if (i % 2 === 0) {
      ctx.fillStyle = "#ffadc0";
      ctx.fillRect(bx - 2, by - 2, 1, 1);
      ctx.fillRect(bx + 3, by - 1, 1, 1);
    }
  }

  return canvas;
}
