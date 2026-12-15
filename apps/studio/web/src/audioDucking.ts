import { computeMusicDuckingVolume, type Timeline } from '../../../../packages/core/index.js';

/**
 * Bộ tạo nhạc nền Lo-Fi Web Audio 100% procedural kèm Auto-Ducking theo timeline (Sprint 4 Task 4.4):
 * - Hạ nhạc nền xuống ~0.15 khi có thoại và nâng lên ~0.45 ở khoảng lặng
 * - Không phụ thuộc file MP3 bên ngoài (zero 404)
 */
export class StudioAudioDuckingPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private stepIdx = 0;
  private enabled = false;
  private playing = false;

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.001;
    this.masterGain.connect(this.ctx.destination);
  }

  private playWarmChord(): void {
    if (!this.ctx || !this.masterGain || !this.playing || !this.enabled) return;
    const chords = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 246.94, 293.66, 392.0], // Em7
    ];
    const chord = chords[this.stepIdx % chords.length]!;
    this.stepIdx += 1;
    const now = this.ctx.currentTime;

    chord.forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.055, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.001, now + 2.35);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 2.4);
    });
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
    }
    if (!next && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  setPlaying(isPlaying: boolean): void {
    this.playing = isPlaying;
    if (isPlaying && this.enabled) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.chordTimer === null) {
        this.playWarmChord();
        this.chordTimer = window.setInterval(() => this.playWarmChord(), 2400);
      }
    } else {
      if (this.chordTimer !== null) {
        clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      }
    }
  }

  updateDucking(timeline: Timeline, currentMs: number): number {
    const vol = computeMusicDuckingVolume(timeline, currentMs, 0.45, 0.15);
    if (this.enabled && this.playing && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(vol * 0.42, this.ctx.currentTime, 0.06);
    }
    return vol;
  }

  dispose(): void {
    this.setPlaying(false);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
