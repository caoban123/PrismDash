import type { GameEventType, SkillSfxCategory } from './types';

const SCALE_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const BASS_PATTERN = [130.81, 130.81, 146.83, 164.81, 196.0, 164.81, 146.83, 130.81];

export class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private beatTimer: number | null = null;
  private beatStep = 0;
  private currentBpm = 128;
  private musicPlaying = false;
  private lastDestroySfxAt = 0;
  private noiseBuffer: AudioBuffer | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public startMusic(bpm: number): void {
    this.currentBpm = bpm;
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    if (this.musicPlaying) {
      this.stopMusic();
    }
    this.musicPlaying = true;
    this.beatStep = 0;
    const stepMs = (60 / this.currentBpm / 2) * 1000; // eighth notes
    this.tickBeat();
    this.beatTimer = window.setInterval(() => this.tickBeat(), stepMs);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }

  private tickBeat(): void {
    if (!this.ctx || this.muted || !this.musicPlaying || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    const step = this.beatStep % 16;

    // Kick drum on quarter notes (0, 2, 4, 6, 8, 10, 12, 14 -> every even 8th, strong on 0,4,8,12)
    if (step % 4 === 0) {
      this.playKick(now, 0.14);
    } else if (step % 2 === 1) {
      this.playHat(now, 0.03);
    }

    // Driving synth bass
    if (step % 2 === 0) {
      const bassFreq = BASS_PATTERN[(step / 2) % BASS_PATTERN.length];
      this.playTone(bassFreq, 'sawtooth', now, 0.16, 0.045, bassFreq * 0.99);
    }

    // Crisp melodic prism arp
    if (step % 2 === 1 || step === 0 || step === 6 || step === 12) {
      const noteIndex = (step * 3 + Math.floor(this.beatStep / 16)) % SCALE_NOTES.length;
      const freq = SCALE_NOTES[noteIndex];
      this.playTone(freq, 'triangle', now, 0.12, 0.035);
    }

    this.beatStep += 1;
  }

  private playKick(time: number, gainValue: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playHat(time: number, gainValue: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(6400, time);
    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.025);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.03);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playNoiseBurst(
    startTime: number,
    duration: number,
    peakGain: number,
    filterFreqStart: number,
    filterFreqEnd: number,
    q = 1.4
  ): void {
    if (!this.ctx) return;
    if (!this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 1.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(filterFreqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreqEnd), startTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  public playEvent(type: GameEventType, sfxCategory?: SkillSfxCategory, detail?: string): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const cat = sfxCategory ?? 'ki_cannon';

    switch (type) {
      case 'tanjiro_dawn_charge':
        this.playTone(114, 'sine', now, 0.31, 0.14, 61);
        this.playNoiseBurst(now + 0.05, 0.22, 0.08, 420, 1650);
        this.playTone(576, 'triangle', now + 0.11, 0.29, 0.08, 846);
        break;
      case 'tanjiro_sword': {
        const fire = detail === 'tanjiro-waltz' || detail === 'tanjiro-sun-dragon';
        const dragon = detail?.endsWith('dragon');
        this.playNoiseBurst(now, dragon ? 0.42 : 0.19, fire ? 0.15 : 0.10, fire ? 2680 : 1580, fire ? 440 : 720);
        this.playTone(fire ? 345 : 472, 'triangle', now + 0.015, 0.14, 0.08, fire ? 160 : 654);
        if (dragon && fire) this.playTone(103, 'sine', now, 0.36, 0.15, 43);
        break;
      }
      case 'tanjiro_cut': {
        const burst = detail?.endsWith('burst');
        const fire = detail?.startsWith('sun');
        this.playNoiseBurst(now, burst ? 0.23 : 0.055, burst ? 0.13 : 0.029, fire ? 2910 : 2100, 630);
        if (burst) this.playTone(fire ? 164 : 430, 'sine', now, 0.19, 0.076, 93);
        break;
      }
      case 'levi_spin':
        this.playNoiseBurst(now, 0.24, 0.10, 3130, 870);
        this.playTone(780, 'triangle', now, 0.19, 0.059, 440);
        break;
      case 'levi_cut':
        if (detail !== 'blitz') this.playNoiseBurst(now, 0.085, 0.067, 4300, 810);
        break;
      case 'levi_blitz':
        for (let i = 0; i < 4; i++) this.playNoiseBurst(now + i * 0.040, 0.051, 0.070, 3100 + i * 320, 820);
        break;
      case 'levi_break':
        this.playNoiseBurst(now, 0.24, 0.12, 2700, 513);
        this.playTone(120, 'sine', now, 0.15, 0.087, 58);
        break;
      case 'mario_fire':
        this.playTone(540, 'triangle', now, 0.12, 0.057, 180);
        break;
      case 'mario_coin':
        this.playTone(680, 'square', now, 0.045, 0.034, 790);
        this.playTone(1060, 'triangle', now + 0.045, 0.15, 0.051, 1310);
        break;
      case 'mario_shell':
        this.playNoiseBurst(now, 0.16, 0.075, 1500, 390);
        this.playTone(detail === 'mega' ? 166 : 240, 'triangle', now, 0.21, 0.085, 540);
        break;
      case 'mario_launch':
        this.playTone(detail === '1-UP!' ? 560 : 268, 'triangle', now, 0.09, 0.037, 605);
        break;
      case 'mario_wave':
        this.playNoiseBurst(now, 0.26, 0.13, 3400, 490);
        this.playTone(138, 'sine', now, 0.24, 0.092, 49);
        break;
      case 'mario_star':
        for (const [i, tone] of [415, 523, 784, 932].entries()) {
          this.playTone(tone, 'triangle', now + 0.16 + i * 0.055, 0.19, 0.05, tone * 1.05);
        }
        break;
      case 'steve_pickaxe':
        this.playNoiseBurst(now, 0.07, 0.07, 2500, 900);
        break;
      case 'steve_block':
        if (detail === 'mine' || detail === 'touch') this.playTone(245, 'square', now, 0.045, 0.024, 100);
        break;
      case 'steve_xp':
        this.playTone(720, 'triangle', now, 0.11, 0.054, 1460);
        break;
      case 'steve_tnt':
        this.playNoiseBurst(now, 0.13, 0.058, 2100, 620);
        break;
      case 'steve_bounce':
        this.playTone(160, 'square', now, 0.07, 0.027, 80);
        break;
      case 'steve_blast':
        this.playNoiseBurst(now, 0.29, 0.15, 1200, 150);
        this.playTone(82, 'sine', now, 0.22, 0.13, 36);
        break;
      case 'steve_creative':
      case 'steve_command':
        this.playTone(392, 'square', now, 0.10, 0.027, 523);
        this.playTone(660, 'triangle', now + 0.08, 0.17, 0.060, 1047);
        break;
      case 'levi_awaken':
        this.playTone(271, 'triangle', now, 0.28, 0.094, 1060);
        this.playNoiseBurst(now + 0.04, 0.24, 0.10, 1280, 730);
        break;
      case 'goku_ki':
        for (let i = 0; i < 3; i++) {
          this.playTone(920 - i * 120, 'triangle', now + 0.055 * i, 0.095, 0.09, 255);
          this.playNoiseBurst(now + 0.055 * i, 0.071, 0.048, 2700, 640);
        }
        break;
      case 'goku_ki_impact':
        this.playTone(160, 'sine', now, 0.13, 0.105, 64);
        this.playNoiseBurst(now, 0.10, 0.078, 1460, 530);
        break;
      case 'goku_kamehameha': {
        const instinct = detail === 'goku-instinct-beam';
        this.playTone(98, 'sine', now, instinct ? 0.80 : 0.60, 0.14, 47);
        this.playTone(instinct ? 483 : 412, 'triangle', now + 0.03, instinct ? 0.72 : 0.54, 0.082, 181);
        this.playNoiseBurst(now, instinct ? 0.76 : 0.57, 0.13, 1800, 590);
        break;
      }
      case 'goku_instinct':
        this.playTone(392, 'sine', now, 0.36, 0.12, 940);
        this.playNoiseBurst(now, 0.31, 0.10, 990, 490);
        break;
      case 'goku_counter':
      case 'goku_warp':
        this.playTone(810, 'triangle', now, 0.08, 0.075, 270);
        this.playTone(112, 'sine', now + 0.025, 0.21, 0.12, 45);
        break;
      case 'jinwoo_daggers':
        for (let i = 0; i < 5; i++) this.playNoiseBurst(now + 0.025 * i, 0.048, 0.063, 3750 - i * 290, 820);
        break;
      case 'jinwoo_authority':
        this.playTone(103, 'sine', now, 0.31, 0.149, 47);
        this.playNoiseBurst(now, 0.17, 0.065, 410, 340);
        break;
      case 'jinwoo_dust':
      case 'jinwoo_minion':
        this.playNoiseBurst(now, 0.08, 0.040, type === 'jinwoo_minion' ? 2500 : 1320, 460);
        break;
      case 'jinwoo_arise':
        this.playTone(57, 'sine', now, 0.53, 0.21, 39);
        this.playTone(224, 'triangle', now + 0.075, 0.32, 0.085, 118);
        break;
      case 'jinwoo_beam':
        this.playNoiseBurst(now, 0.49, 0.14, 1700, 610);
        this.playTone(85, 'sine', now, 0.42, 0.13, 36);
        break;
      case 'armin_grapple':
        this.playNoiseBurst(now, 0.19, 0.09, 2900, 780);
        this.playTone(940, 'triangle', now, 0.095, 0.076, 420);
        break;
      case 'armin_spear':
        if (detail === 'pin') this.playTone(1280, 'triangle', now, 0.084, 0.052, 780);
        else this.playNoiseBurst(now, 0.14, 0.077, 2450, 820);
        break;
      case 'armin_blast':
      case 'armin_colossal': {
        const giant = type === 'armin_colossal';
        this.playTone(giant ? 70 : 104, 'sine', now, giant ? 0.65 : 0.25, giant ? 0.25 : 0.15, 36);
        this.playNoiseBurst(now, giant ? 0.72 : 0.34, 0.16, 970, 440);
        break;
      }
      case 'armin_step':
        this.playTone(65, 'sine', now, 0.14, 0.070, 40);
        break;
      case 'armin_sweep':
      case 'armin_steam':
        this.playNoiseBurst(now, type === 'armin_steam' ? 0.61 : 0.25, 0.097, type === 'armin_steam' ? 2110 : 520, 710);
        break;
      case 'sukuna_slice':
        this.playNoiseBurst(now, detail === 'world' ? 0.22 : 0.10, 0.10, 4000, 720);
        this.playTone(detail === 'world' ? 440 : 870, 'triangle', now, 0.12, 0.085, 144);
        break;
      case 'sukuna_fire':
        this.playNoiseBurst(now, 0.31, 0.13, 2160, 710);
        this.playTone(360, 'triangle', now, 0.19, 0.08, 98);
        break;
      case 'sukuna_burst':
        this.playTone(90, 'sine', now, 0.48, detail === 'hell' ? 0.23 : 0.17, 37);
        this.playNoiseBurst(now, 0.56, 0.15, 980, 310);
        break;
      case 'sukuna_domain':
        this.playTone(63, 'sine', now, 0.51, 0.21, 39);
        this.playTone(266, 'triangle', now + 0.055, 0.30, 0.09, 125);
        break;
      case 'saitama_punch': {
        const combo = detail === 'saitama-combo';
        const flip = detail === 'saitama-flip';
        this.playTone(combo ? 149 : 79, 'sine', now, combo ? 0.10 : 0.40, combo ? 0.13 : 0.22, combo ? 53 : 33);
        this.playNoiseBurst(now, combo ? 0.10 : 0.44, combo ? 0.09 : 0.16, flip ? 960 : 1840, 380);
        if (flip) this.playNoiseBurst(now + 0.12, 0.48, 0.08, 510, 330);
        break;
      }
      case 'zoro_sword': {
        const king = detail === 'zoro-king';
        const cannon = detail === 'zoro-cannon';
        this.playNoiseBurst(now, king ? 0.42 : 0.13, king ? 0.18 : 0.10, cannon ? 2250 : 3350, king ? 330 : 740);
        this.playTone(cannon ? 1080 : 790, 'triangle', now + 0.013, 0.16, 0.086, cannon ? 430 : 250);
        if (king || detail === 'zoro-haki') this.playTone(106, 'sine', now, king ? 0.38 : 0.17, 0.12, 45);
        break;
      }
      case 'gojo_skill':
        if (detail === 'merge') {
          this.playTone(420, 'sine', now, 0.15, 0.061, 820);
          this.playTone(260, 'triangle', now + 0.032, 0.14, 0.053, 575);
        } else if (detail === 'purple' || detail === 'purple-max') {
          this.playTone(detail === 'purple-max' ? 102 : 157, 'sine', now, 0.33, 0.17, 34);
          this.playNoiseBurst(now, 0.31, 0.14, 2940, 450);
        } else if (detail === 'domain') {
          this.playTone(92, 'sine', now, 0.43, 0.18, 38);
          this.playTone(618, 'triangle', now + 0.12, 0.33, 0.064, 887);
        } else if (detail === 'red-burst') {
          this.playTone(125, 'sine', now, 0.26, 0.15, 45);
          this.playNoiseBurst(now, 0.23, 0.12, 1450, 280);
        } else if (detail === 'blue' || detail === 'red') {
          this.playTone(detail === 'blue' ? 910 : 375, 'triangle', now, 0.18, 0.078, 167);
          this.playNoiseBurst(now, 0.12, 0.053, 580, 1740);
        } else if (detail === 'blue-dust') {
          this.playTone(1050 * jitter, 'sine', now, 0.11, 0.019, 360);
        }
        break;
      case 'sasuke_skill':
        if (detail === 'chidori') {
          this.playNoiseBurst(now, 0.16, 0.11, 4450, 1020, 1.17);
          this.playTone(620, 'triangle', now, 0.13, 0.067, 290);
        } else if (detail === 'amaterasu') {
          this.playTone(244, 'sine', now, 0.24, 0.10, 63);
          this.playNoiseBurst(now + 0.025, 0.23, 0.11, 1360, 390);
        } else if (detail === 'armor' || detail === 'indra') {
          this.playTone(detail === 'indra' ? 145 : 91, 'sine', now, 0.35, 0.16, 38);
          this.playNoiseBurst(now, 0.29, 0.13, 2680, 398, 1.02);
          this.playTone(430, 'triangle', now + 0.084, 0.22, 0.072, 692);
        } else if (detail === 'sword') {
          this.playNoiseBurst(now, 0.19, 0.093, 2750, 870);
          this.playTone(193, 'triangle', now, 0.16, 0.077, 91);
        } else {
          this.playNoiseBurst(now, 0.053, 0.035, detail === 'burn' ? 1360 : 2940, 680);
        }
        break;
      case 'naruto_chakra':
        if (detail === 'naruto-smoke') {
          this.playNoiseBurst(now, 0.11, 0.069, 1340, 360);
          this.playTone(230, 'sine', now + 0.02, 0.09, 0.05, 94);
        } else if (detail === 'naruto-tail' || detail === 'naruto-rasengan-hit') {
          this.playNoiseBurst(now, 0.10, 0.06, detail === 'naruto-tail' ? 2260 : 3100, 610);
        } else if (detail === 'naruto-vortex' || detail === 'naruto-rasengan-burst') {
          this.playTone(174, 'sine', now, 0.19, 0.12, 55);
          this.playNoiseBurst(now, detail === 'naruto-vortex' ? 0.25 : 0.23, 0.16, 2590, 410);
        } else if (detail === 'naruto-fox' || detail === 'naruto-bomb-blast') {
          this.playTone(98, 'sine', now, 0.40, 0.18, 36);
          this.playNoiseBurst(now, 0.37, 0.14, 1380, 280);
        } else if (detail === 'naruto-bomb') {
          this.playTone(162, 'sine', now, 0.31, 0.10, 75);
          this.playNoiseBurst(now, 0.23, 0.071, 1170, 360);
        } else {
          this.playNoiseBurst(now, 0.34, 0.12, 3400, 920);
          this.playTone(940, 'triangle', now, 0.39, 0.07, 470);
        }
        break;
      case 'zenitsu_focus':
        this.playTone(82, 'sine', now, 0.27, 0.17, 46);
        this.playTone(540, 'sine', now + 0.095, 0.32, 0.09, 1120);
        this.playNoiseBurst(now + 0.095, 0.16, 0.06, 460, 2500);
        break;
      case 'zenitsu_cut': {
        const finish = detail === '3' || detail === 'counter';
        const dodge = detail === 'dodge';
        const pitch = detail === '2' ? 1420 : detail === '3' ? 760 : 1130;
        this.playNoiseBurst(now, finish ? 0.19 : 0.10, dodge ? 0.045 : 0.16, 3500, finish ? 430 : 1050, 1.05);
        this.playTone(pitch, 'triangle', now + 0.009, 0.13, dodge ? 0.035 : 0.115, pitch * 0.57);
        if (finish) this.playTone(115, 'sine', now + 0.014, 0.24, 0.18, 41);
        break;
      }
      case 'rubber_release':
        this.playTone(155 * jitter, 'triangle', now, 0.087, 0.061, 570);
        this.playNoiseBurst(now, 0.052, 0.030, 760, 2280);
        break;
      case 'luffy_punch':
        this.playNoiseBurst(now, detail === 'roc' ? 0.26 : 0.093, detail === 'hit' ? 0.041 : 0.12, 1750, 465);
        this.playTone(detail === 'hit' ? 150 : 98, 'triangle', now, 0.10, 0.05, 52);
        break;
      case 'luffy_toon':
        this.playTone(178 * jitter, 'sine', now + 0.045, 0.13, 0.044, 515);
        break;
      case 'luffy_lightning':
        this.playNoiseBurst(now, 0.23, 0.12, 2800, 245, 1.1);
        this.playTone(detail === 'throw' ? 315 : 106, 'triangle', now, 0.22, 0.08, 62);
        break;
      case 'haki_impact':
        this.playTone(110, 'sine', now, 0.26, 0.23, 38);
        this.playNoiseBurst(now, 0.18, 0.19, 2100, 240, 0.95);
        this.playTone(52, 'triangle', now + 0.055, 0.14, 0.12, 26);
        break;
      case 'gear_bounce':
        this.playTone(149, 'sine', now, 0.17, 0.13, 440);
        this.playTone(328, 'triangle', now + 0.055, 0.12, 0.068, 770);
        break;
      case 'gear_awaken':
        [0, 0.12, 0.24].forEach((offset, index) => {
          this.playTone(93 + index * 16, 'sine', now + offset, 0.13, 0.17, 43);
          this.playNoiseBurst(now + offset, 0.08, 0.08, 920, 220);
        });
        break;
      case 'jump':
        this.playTone(320 * jitter, 'triangle', now, 0.11, 0.12, 620 * jitter);
        break;
      case 'double_jump':
        this.playTone(460 * jitter, 'triangle', now, 0.14, 0.14, 960 * jitter);
        this.playTone(690 * jitter, 'sine', now + 0.03, 0.16, 0.11, 1280 * jitter);
        break;
      case 'duck':
        this.playTone(270 * jitter, 'triangle', now, 0.09, 0.09, 115 * jitter);
        break;
      case 'land':
        this.playTone(130 * jitter, 'sine', now, 0.055, 0.05, 72);
        break;
      case 'pad':
        this.playTone(280, 'sawtooth', now, 0.18, 0.11, 880);
        this.playTone(560, 'triangle', now + 0.04, 0.18, 0.1, 1180);
        break;
      case 'orb':
        this.playTone(523.25 * jitter, 'sine', now, 0.14, 0.13, 1046.5);
        this.playTone(784 * jitter, 'triangle', now + 0.02, 0.15, 0.09, 1318.5);
        break;
      case 'coin':
        this.playTone(987.77, 'sine', now, 0.09, 0.12);
        this.playTone(1318.51, 'triangle', now + 0.075, 0.18, 0.13);
        break;
      case 'energy':
        this.playTone(523.25 * jitter, 'triangle', now, 0.09, 0.12, 783.99 * jitter);
        this.playTone(1046.5 * jitter, 'sine', now + 0.045, 0.15, 0.11, 1567.98);
        break;
      case 'invincible_start': {
        const starChord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        starChord.forEach((f, idx) => {
          this.playTone(f, 'triangle', now + idx * 0.045, 0.34, 0.13, f * 1.04);
        });
        this.playKick(now, 0.24);
        break;
      }
      case 'invincible_end':
        this.playTone(659.25, 'sine', now, 0.14, 0.09, 392);
        this.playTone(493.88, 'triangle', now + 0.08, 0.18, 0.08, 261.63);
        break;
      case 'ammo':
        this.playTone(587.33 * jitter, 'sine', now, 0.08, 0.11, 880 * jitter);
        this.playTone(1174.66 * jitter, 'triangle', now + 0.04, 0.13, 0.09, 1567.98);
        break;
      case 'kamehameha':
        if (cat === 'blade_slash') {
          // Sharp metallic katana unsheathe ring + high-speed air slice
          this.playTone(1860 * jitter, 'sine', now, 0.14, 0.11, 2940);
          this.playTone(940, 'triangle', now + 0.02, 0.22, 0.12, 260);
          this.playNoiseBurst(now, 0.32, 0.2, 5200, 1100, 2.4);
          this.playNoiseBurst(now + 0.08, 0.24, 0.14, 3800, 820, 1.8);
        } else if (cat === 'thunder_crack') {
          // High-voltage lightning snap + rolling thunder crackle
          this.playKick(now, 0.28);
          this.playTone(1600, 'sawtooth', now, 0.12, 0.11, 220);
          this.playTone(88, 'sawtooth', now + 0.02, 0.44, 0.15, 36);
          this.playNoiseBurst(now, 0.42, 0.24, 4800, 420, 1.1);
        } else if (cat === 'heavy_punch') {
          // Colossal sub-bass impact thud + compressed Mach shockwave
          this.playKick(now, 0.36);
          this.playTone(150, 'sine', now, 0.34, 0.22, 34);
          this.playTone(95, 'triangle', now + 0.03, 0.28, 0.14, 42);
          this.playNoiseBurst(now + 0.01, 0.28, 0.2, 1600, 280, 0.8);
        } else if (cat === 'void_domain') {
          // Eerie spatial distortion sweep + dark cursed slash chime
          this.playTone(540, 'sine', now, 0.26, 0.12, 190);
          this.playTone(112, 'sawtooth', now + 0.01, 0.48, 0.13, 46);
          this.playTone(880, 'triangle', now + 0.04, 0.24, 0.08, 440);
          this.playNoiseBurst(now, 0.42, 0.16, 2600, 380, 1.6);
        } else if (cat === 'arcade_element') {
          // Crisp retro-arcade rising arpeggio + fiery/crystal burst
          this.playTone(523.25, 'square', now, 0.08, 0.08, 784);
          this.playTone(784, 'triangle', now + 0.06, 0.16, 0.11, 1318.5);
          this.playNoiseBurst(now + 0.02, 0.3, 0.15, 3400, 900, 1.4);
        } else {
          // Iconic Dragon Ball ki charge spike + massive sub boom + roaring plasma beam
          this.playTone(260, 'sine', now, 0.09, 0.15, 1180);
          this.playKick(now + 0.02, 0.28);
          this.playTone(125, 'sawtooth', now + 0.02, 0.52, 0.14, 52);
          this.playTone(246.94, 'sawtooth', now + 0.03, 0.48, 0.08, 196);
          this.playTone(493.88, 'triangle', now + 0.03, 0.46, 0.08, 740);
          this.playNoiseBurst(now + 0.02, 0.52, 0.18, 2200, 620, 0.9);
        }
        break;
      case 'hollow_purple_charge':
        if (cat === 'blade_slash') {
          this.playTone(1320, 'sine', now, 0.3, 0.1, 2200);
          this.playTone(220, 'triangle', now, 0.32, 0.09, 440);
          this.playNoiseBurst(now, 0.3, 0.08, 1200, 4800, 2.6);
        } else if (cat === 'thunder_crack') {
          this.playTone(880, 'sawtooth', now, 0.3, 0.09, 1760);
          this.playNoiseBurst(now, 0.32, 0.12, 1600, 5200, 2.0);
        } else if (cat === 'heavy_punch') {
          this.playTone(110, 'sine', now, 0.32, 0.16, 60);
          this.playNoiseBurst(now, 0.28, 0.1, 900, 240, 1.2);
        } else {
          // Converging harmonic tension before singularity snap
          this.playTone(740, 'sine', now, 0.34, 0.1, 440);
          this.playTone(165, 'sawtooth', now, 0.34, 0.09, 330);
          this.playTone(1108, 'triangle', now + 0.06, 0.28, 0.07, 660);
          this.playNoiseBurst(now, 0.34, 0.09, 520, 3400, 2.2);
        }
        break;
      case 'hollow_purple':
        if (cat === 'blade_slash') {
          // Colossal dimensional katana cleave + resonant steel echo
          this.playKick(now, 0.34);
          this.playTone(2093, 'sine', now, 0.28, 0.12, 880);
          this.playTone(110, 'sawtooth', now + 0.01, 0.85, 0.16, 38);
          this.playNoiseBurst(now, 0.78, 0.25, 5800, 520, 1.4);
        } else if (cat === 'thunder_crack') {
          // Cataclysmic sky-splitting thunderbolt roar
          this.playKick(now, 0.38);
          this.playTone(92, 'sawtooth', now, 1.05, 0.2, 28);
          this.playTone(1760, 'sawtooth', now, 0.18, 0.1, 240);
          this.playNoiseBurst(now, 1.0, 0.28, 6200, 260, 0.9);
        } else if (cat === 'heavy_punch') {
          // Serious Punch / King Kong Gun earth-shattering shockwave drop!
          this.playKick(now, 0.44);
          this.playTone(78, 'sine', now, 1.05, 0.28, 22);
          this.playTone(130, 'triangle', now + 0.02, 0.75, 0.16, 32);
          this.playNoiseBurst(now, 0.9, 0.26, 2200, 180, 0.7);
        } else if (cat === 'arcade_element') {
          // Super Star / Diamond Quake heroic fanfare + crystal rumble
          this.playKick(now, 0.32);
          this.playTone(523.25, 'triangle', now, 0.24, 0.12, 1046.5);
          this.playTone(783.99, 'triangle', now + 0.08, 0.28, 0.11, 1567.98);
          this.playTone(110, 'sawtooth', now, 0.78, 0.14, 48);
          this.playNoiseBurst(now, 0.75, 0.18, 3200, 440, 1.1);
        } else {
          // Colossal spatial erasure / mega cannon bass drop + resonant chord
          this.playKick(now, 0.36);
          this.playTone(96, 'sine', now, 1.05, 0.24, 28);
          this.playTone(73.42, 'sawtooth', now + 0.01, 1.0, 0.14, 41.2);
          this.playTone(146.83, 'sawtooth', now + 0.02, 0.95, 0.09, 110);
          this.playTone(220, 'triangle', now + 0.02, 0.9, 0.08, 185);
          this.playTone(587.33, 'sine', now + 0.03, 0.72, 0.07, 293.66);
          this.playNoiseBurst(now, 1.05, 0.24, 2800, 320, 0.75);
        }
        break;
      case 'obstacle_destroy':
        if (now - this.lastDestroySfxAt < 0.045) break;
        this.lastDestroySfxAt = now;
        this.playTone(340 * jitter, 'sawtooth', now, 0.14, 0.12, 85);
        this.playTone(920 * jitter, 'triangle', now, 0.11, 0.09, 1680 * jitter);
        this.playNoiseBurst(now, 0.12, 0.1, 3200, 900, 1.8);
        break;
      case 'pit_bridge':
        // Ground-rise crystalline thump when sealing a pit underneath the player
        this.playTone(130, 'triangle', now, 0.16, 0.12, 260);
        this.playTone(392 * jitter, 'sine', now + 0.03, 0.18, 0.08, 587.33 * jitter);
        break;
      case 'portal':
        this.playTone(260, 'sawtooth', now, 0.28, 0.09, 780);
        this.playTone(520, 'sine', now + 0.05, 0.3, 0.1, 1040);
        break;
      case 'crash':
        this.playKick(now, 0.25);
        this.playTone(210, 'sawtooth', now, 0.24, 0.16, 48);
        this.playTone(145, 'square', now + 0.03, 0.22, 0.11, 36);
        break;
      case 'victory': {
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((f, idx) => {
          this.playTone(f, 'triangle', now + idx * 0.09, 0.34, 0.13);
        });
        break;
      }
    }
  }

  public playPurchase(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 880, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      this.playTone(f, 'triangle', now + i * 0.055, 0.22, 0.12);
    });
  }
}
