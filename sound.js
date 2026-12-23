// 轻量 8-bit 治愈音效合成器（零外部音频依赖，基于 Web Audio API）

class CozySound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, startOffset, duration, type = "triangle", gainPeak = 0.08) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 放置显卡：清脆轻柔的木琴/气泡音
  playDrop() {
    this.tone(587.33, 0, 0.09, "triangle", 0.06); // D5
    this.tone(880.0, 0.045, 0.11, "sine", 0.05); // A5
  }

  // 间隔太近提示：极轻的闷音
  playTooClose() {
    this.tone(240, 0, 0.08, "triangle", 0.04);
  }

  // 吃下显卡 + 宝石入槽：根据当前槽数音高递增
  playEat(gemIndex) {
    const base = [523.25, 659.25, 783.99][Math.min(2, Math.max(0, gemIndex - 1))];
    this.tone(base, 0, 0.1, "triangle", 0.08);
    this.tone(base * 1.25, 0.07, 0.14, "triangle", 0.08);
    this.tone(base * 1.5, 0.14, 0.2, "sine", 0.07);
  }

  // 槽孔全满：治愈系升级和弦琶音
  playAscend() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.tone(n, idx * 0.075, 0.35, "triangle", 0.08);
    });
  }

  // 倒计时轻滴答
  playTick() {
    this.tone(987.77, 0, 0.06, "sine", 0.04);
  }
}

export const sound = new CozySound();
