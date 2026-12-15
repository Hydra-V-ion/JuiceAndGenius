/**
 * Synthétiseur audio Web Audio API (zéro fichier externe requis)
 * Gère les bruitages de lame, d'éclatement juteux, d'explosion/buzzer et les jingles.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'school_ninja_muted';

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem(STORAGE_KEY) === 'true';
      this.lastSwishTime = 0;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 0.5);
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      localStorage.setItem(STORAGE_KEY, String(this.muted));
      return this.muted;
    }

    isMuted() {
      return this.muted;
    }

    /** Sifflement de katana lors d'un mouvement rapide */
    playSwish(intensity = 1) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      if (now - this.lastSwishTime < 0.14) return;
      this.lastSwishTime = now;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const baseFreq = 900 + Math.min(intensity, 2) * 500;
      filter.frequency.setValueAtTime(baseFreq * 1.4, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.14);
      filter.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      src.start(now);
      src.stop(now + 0.16);
    }

    /** Éclatement juteux + carillon qui monte avec le combo */
    playSliceSuccess(combo = 1) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      // 1. Petit bruit juteux (burst filtré)
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const lp = ctx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.setValueAtTime(1400, now);
        lp.frequency.exponentialRampToValueAtTime(420, now + 0.11);
        lp.Q.value = 1.5;

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.24, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        noise.connect(lp);
        lp.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.13);
      }

      // 2. "Pop" fruité
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(240, now);
      popOsc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
      popGain.gain.setValueAtTime(0.22, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.095);

      // 3. Carillon pentatonique ascendant selon le combo
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const idx = Math.min(Math.max(0, combo - 1), pentatonic.length - 1);
      const note1 = pentatonic[idx];
      const note2 = note1 * 1.25;

      this._playTone(note1, now + 0.02, 0.14, 'triangle', 0.16);
      this._playTone(note2, now + 0.08, 0.2, 'triangle', 0.14);
    }

    /** Explosion / buzzer sur une mauvaise réponse */
    playBombError() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      // Bruit d'explosion grave
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(650, now);
        lp.frequency.exponentialRampToValueAtTime(90, now + 0.35);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.35, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        noise.connect(lp);
        lp.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.38);
      }

      // Buzzer descendant
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.32);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }

    /** Son discret lorsqu'une bonne réponse retombe hors écran */
    playMiss() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      this._playTone(330, now, 0.14, 'sine', 0.15, 240);
      this._playTone(230, now + 0.12, 0.22, 'sine', 0.14, 165);
    }

    /** Petit jingle d'accélération (tous les 50 points) */
    playLevelUp() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        this._playTone(freq, now + i * 0.065, 0.18, 'triangle', 0.14);
      });
    }

    /** Jingle de fin de partie / victoire dojo */
    playGameOver(isGoodScore = false) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const melody = isGoodScore
        ? [523.25, 587.33, 659.25, 783.99, 1046.5]
        : [440, 392, 349.23, 293.66];

      melody.forEach((freq, i) => {
        const dur = i === melody.length - 1 ? 0.45 : 0.16;
        this._playTone(freq, now + i * 0.13, dur, 'triangle', 0.16);
      });
    }

    /** Son de clic UI */
    playClick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      this._playTone(620, ctx.currentTime, 0.06, 'sine', 0.1, 780);
    }

    _playTone(freq, startTime, duration, type = 'sine', volume = 0.15, endFreq = null) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
      }

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }
  }

  global.SchoolNinjaAudio = new SoundManager();
})(window);
