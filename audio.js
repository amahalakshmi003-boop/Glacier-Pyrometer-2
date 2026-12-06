/**
 * Procedural Web Audio synthesizer for alpine sound effects and snowstorm ambience.
 * Completely self-contained with zero external audio files.
 */
(function (global) {
  "use strict";

  const CBP = (global.CBP = global.CBP || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.windGain = null;
      this.windFilter = null;
      this.ambienceStarted = false;
      this.muted = false;
      this.lastScanPing = 0;
      this.lastCrackTime = 0;
      this.lastAlarmTime = 0;
    }

    /** Lazily initializes and unlocks Web Audio after the first user gesture. */
    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : 1;
          this.masterGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.ambienceStarted) {
        this._initSnowstormAmbience();
      }
    }

    _initSnowstormAmbience() {
      if (!this.ctx || !this.masterGain || this.ambienceStarted) return;
      this.ambienceStarted = true;

      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Soft brown/pink-filtered wind noise
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.8;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = "bandpass";
      this.windFilter.frequency.value = 340;
      this.windFilter.Q.value = 1.4;

      // Slow LFO modulates wind howl pitch
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 135;
      lfo.connect(lfoGain);
      lfoGain.connect(this.windFilter.frequency);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.018;

      noise.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);

      noise.start();
      lfo.start();
    }

    /** Adjusts snowstorm ambience smoothly without interfering with gameplay SFX. */
    setAmbience(isActive, intensity) {
      if (!this.ctx || !this.windGain || this.ctx.state !== "running") return;
      const target = isActive && !this.muted ? 0.014 + CBP.clamp(intensity || 0, 0, 1) * 0.032 : 0.008;
      this.windGain.gain.setTargetAtTime(this.muted ? 0 : target, this.ctx.currentTime, 0.25);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.03);
      }
      return this.muted;
    }

    _playTone(freqStart, freqEnd, duration, type, volume, delaySec) {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
      const start = this.ctx.currentTime + (delaySec || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freqStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);

      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + duration);
    }

    playUiClick() {
      this.unlock();
      this._playTone(560, 820, 0.075, "triangle", 0.08);
    }

    playSelectControl() {
      this.unlock();
      this._playTone(620, 920, 0.085, "sine", 0.075);
    }

    playCorrectMatch() {
      this.unlock();
      this._playTone(587.33, 610, 0.11, "triangle", 0.09, 0);
      this._playTone(880, 920, 0.18, "sine", 0.095, 0.07);
    }

    playIncorrectMatch() {
      this.unlock();
      this._playTone(250, 180, 0.12, "sawtooth", 0.075, 0);
      this._playTone(190, 130, 0.16, "sawtooth", 0.075, 0.09);
    }

    playInvalid() {
      this.unlock();
      this._playTone(190, 130, 0.14, "sawtooth", 0.07);
    }

    playOverheatAlarm(isCritical) {
      if (this.muted) return;
      const now = performance.now();
      const interval = isCritical ? 950 : 1750;
      if (now - this.lastAlarmTime < interval) return;
      this.lastAlarmTime = now;

      if (isCritical) {
        this._playTone(880, 1080, 0.09, "triangle", 0.055, 0);
        this._playTone(880, 1140, 0.11, "triangle", 0.055, 0.12);
      } else {
        this._playTone(680, 790, 0.11, "sine", 0.04, 0);
      }
    }

    playJump() {
      this._playTone(230, 440, 0.14, "sine", 0.09);
    }

    playScanPing(tempC) {
      const now = performance.now();
      if (now - this.lastScanPing < 180) return;
      this.lastScanPing = now;
      const pitch = tempC > -2 ? 960 : tempC > -5 ? 740 : 580;
      this._playTone(pitch, pitch * 1.12, 0.07, "sine", 0.045);
    }

    playCryoPulse() {
      this._playTone(980, 260, 0.28, "triangle", 0.12);
    }

    playCollect() {
      this._playTone(660, 990, 0.12, "sine", 0.09, 0);
      this._playTone(990, 1320, 0.14, "sine", 0.07, 0.06);
    }

    playIceCrack(severity) {
      const now = performance.now();
      if (now - this.lastCrackTime < 150) return;
      this.lastCrackTime = now;
      const base = severity > 0.6 ? 190 : 280;
      this._playTone(base, 75, 0.11, "sawtooth", 0.07);
    }

    playCollapse() {
      this._playTone(220, 52, 0.42, "sawtooth", 0.14);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this._playTone(freq, freq * 1.02, 0.24, "triangle", 0.09, idx * 0.09);
      });
    }
  }

  CBP.SoundEngine = SoundEngine;
})(window);
