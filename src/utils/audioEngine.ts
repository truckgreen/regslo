import type { AudioPresetId } from '../types/wrapped';

interface ChordSequence {
  bpm: number;
  chords: number[][];
  melody: number[];
  waveform: OscillatorType;
  filterFreq: number;
}

const PRESET_SEQUENCES: Record<AudioPresetId, ChordSequence> = {
  'piano-medianoche': {
    bpm: 72,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    melody: [523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 440.0, 392.0],
    waveform: 'triangle',
    filterFreq: 1450,
  },
  'lluvia-invierno': {
    bpm: 64,
    chords: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 440.0], // Am
    ],
    melody: [440.0, 523.25, 493.88, 440.0, 392.0, 349.23, 392.0, 440.0],
    waveform: 'sine',
    filterFreq: 1100,
  },
  'vals-octubre': {
    bpm: 84,
    chords: [
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [174.61, 220.0, 261.63, 349.23], // F
    ],
    melody: [587.33, 523.25, 466.16, 440.0, 466.16, 523.25, 392.0, 349.23],
    waveform: 'triangle',
    filterFreq: 1650,
  },
  'luz-vela': {
    bpm: 68,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ],
    melody: [392.0, 493.88, 587.33, 493.88, 440.0, 392.0, 369.99, 392.0],
    waveform: 'sine',
    filterFreq: 1250,
  },
  'cafe-contigo': {
    bpm: 78,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ],
    melody: [523.25, 587.33, 659.25, 587.33, 523.25, 440.0, 493.88, 523.25],
    waveform: 'triangle',
    filterFreq: 1750,
  },
  'brisa-24': {
    bpm: 70,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
    ],
    melody: [659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 523.25, 392.0],
    waveform: 'sine',
    filterFreq: 1500,
  },
};

export class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private muted = false;
  private activePreset: AudioPresetId = 'piano-medianoche';
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.22;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playNote(freq: number, startTime: number, duration: number, volume: number, seq: ChordSequence): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = seq.waveform;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(seq.filterFreq, startTime);
    filter.Q.value = 0.8;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private tick(): void {
    if (!this.playing) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const seq = PRESET_SEQUENCES[this.activePreset] ?? PRESET_SEQUENCES['piano-medianoche'];
    const beatMs = (60 / seq.bpm) * 1000;
    const beatSec = beatMs / 1000;
    const now = ctx.currentTime + 0.03;

    const chordIndex = Math.floor(this.step / 2) % seq.chords.length;
    if (this.step % 2 === 0) {
      const chord = seq.chords[chordIndex];
      chord.forEach((freq, idx) => {
        this.playNote(freq, now + idx * 0.04, beatSec * 2.4, 0.14, seq);
      });
    }

    const melodyNote = seq.melody[this.step % seq.melody.length];
    this.playNote(melodyNote, now + 0.02, beatSec * 1.15, 0.18, seq);

    this.step += 1;
    this.timerId = window.setTimeout(() => this.tick(), beatMs);
  }

  public start(presetId: AudioPresetId): void {
    this.activePreset = presetId;
    this.playing = true;
    this.clearTimer();
    this.step = 0;
    this.tick();
  }

  public stop(): void {
    this.playing = false;
    this.clearTimer();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.06);
    }
  }

  public destroy(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}
