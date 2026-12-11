/**
 * 100% offline procedural Web Audio API sound synthesizer.
 * Zero remote files or network requests.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    dur = 0.12,
    type: OscillatorType = 'sine',
    vol = 0.14,
    slideTo: number | null = null,
    delay = 0,
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  giggle(): void {
    this.tone(540, 0.09, 'triangle', 0.15, 760, 0);
    this.tone(720, 0.11, 'triangle', 0.15, 980, 0.09);
  }

  chomp(): void {
    this.tone(240, 0.08, 'triangle', 0.16, 150, 0);
    this.tone(290, 0.08, 'triangle', 0.16, 190, 0.11);
    this.tone(520, 0.14, 'sine', 0.12, 680, 0.22);
  }

  combineChime(): void {
    this.tone(523, 0.1, 'triangle', 0.14, 659, 0);
    this.tone(659, 0.1, 'triangle', 0.14, 784, 0.1);
    this.tone(1046, 0.22, 'sine', 0.16, null, 0.2);
  }

  bubble(step = 0): void {
    const scale = [440, 523, 587, 659, 784, 880, 1046];
    const f = scale[step % scale.length];
    this.tone(f * 0.85, 0.11, 'sine', 0.14, f * 1.25, 0);
  }

  boing(): void {
    this.tone(240, 0.16, 'sine', 0.12, 340, 0);
  }

  coin(): void {
    this.tone(988, 0.08, 'sine', 0.12, null, 0);
    this.tone(1319, 0.16, 'sine', 0.12, null, 0.07);
  }

  crack(): void {
    this.tone(360, 0.06, 'square', 0.08, 190, 0);
    this.tone(520, 0.07, 'triangle', 0.1, 660, 0.05);
  }

  lullaby(): void {
    this.tone(523, 0.25, 'sine', 0.09, null, 0);
    this.tone(440, 0.28, 'sine', 0.09, null, 0.24);
    this.tone(392, 0.35, 'sine', 0.09, null, 0.5);
  }

  step(): void {
    this.tone(320 + Math.random() * 140, 0.05, 'triangle', 0.1, 460, 0);
  }

  fanfare(): void {
    const notes = [523, 659, 784, 1046, 784, 1046];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
    notes.forEach((n, i) =>
      this.tone(n, i === notes.length - 1 ? 0.36 : 0.12, 'triangle', 0.15, null, times[i]),
    );
  }
}
