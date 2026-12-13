// Audio engine: EQ + Sargam FX chain (reverb/echo/chorus/8D/vocal
// remover), loudness normalisation, hearing cap, sleep fade, silence
// skipping. Graph: source -> 10-band EQ -> analyser -> FX -> master ->
// destination. Every FX stage is wet/dry so toggles never rewire.

import { store } from '../../lib/format';

export const EQ_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  Treble: [0, 0, 0, 0, 0, 1, 2, 4, 5, 6],
  Vocal: [-2, -1, 0, 1, 3, 4, 3, 1, 0, -1],
  Rock: [4, 3, 2, 0, -1, 1, 3, 4, 4, 3],
  Pop: [2, 3, 3, 2, 0, 0, 1, 2, 3, 3],
  Jazz: [3, 2, 1, 1, 0, 0, 1, 2, 3, 4],
  'Lo-Fi': [4, 3, 2, 1, 0, -1, -2, -3, -4, -5],
};

export interface FxSettings {
  crossfade: number; // seconds, 0 = off
  reverb: boolean; reverbAmount: number;
  echo: boolean; echoAmount: number; echoTime: number;
  chorus: boolean; chorusAmount: number;
  eightD: boolean; eightDSpeed: number;
  vocalRemover: boolean;
  normalise: boolean;
  speed: number; preservePitch: boolean;
  silenceSkip: boolean;
  volumeCap: number; // percent
}

export const DEFAULT_FX: FxSettings = {
  crossfade: 0,
  reverb: false, reverbAmount: 0.35,
  echo: false, echoAmount: 0.3, echoTime: 0.28,
  chorus: false, chorusAmount: 0.4,
  eightD: false, eightDSpeed: 0.12,
  vocalRemover: false,
  normalise: false,
  speed: 1, preservePitch: true,
  silenceSkip: false,
  volumeCap: 100,
};

interface WetDry { input: GainNode; wet: GainNode; dry: GainNode; output: GainNode }

export class AudioEngine {
  audio: HTMLAudioElement;
  fx: FxSettings;
  eq = store.get('eq', { on: false, preset: 'Flat', gains: [...EQ_PRESETS.Flat] });
  private ctx: AudioContext | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  analyser: AnalyserNode | null = null;
  private master: GainNode | null = null;
  private stages: Record<string, WetDry> = {};
  private panner: StereoPannerNode | null = null;
  private pannerLfo: OscillatorNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  ready = false;
  private sleepTimer: number | null = null;
  sleepEndsAt = 0;
  private silenceSince = 0;
  private silenceSkips = 0;
  onSleepEnd: (() => void) | null = null;
  /** Fired when the graph is producing no sound while the element plays
   *  (suspended context or zero RMS) — the UI shows "Tap to enable
   *  sound". Cleared (false) once sound is flowing again. */
  onSilent: ((blocked: boolean) => void) | null = null;
  private watchTimer: number | null = null;
  private watchSilentTicks = 0;
  private watchLastCt = 0;
  private watchBlocked = false;
  private sleepBaseVolume = 1;
  private sleepWasActive = false;

  constructor(audio: HTMLAudioElement) {
    this.audio = audio;
    this.fx = { ...DEFAULT_FX, ...store.get('fx', {}) };
  }

  saveFx() { store.set('fx', this.fx); this.applyFx(); }
  saveEq() { store.set('eq', this.eq); this.applyEq(); }

  /** True when something actually needs the WebAudio graph: the EQ is
   *  on, or any FX that reads the signal (reverb/echo/chorus/8D/vocal
   *  remover/normalise/silence skip). Crossfade, speed/pitch and the
   *  volume cap are element-level and never need the graph. When this
   *  is false the <audio> element plays DIRECT, exactly like the
   *  pre-Sargam vanilla player — no AudioContext, so no suspended-
   *  context silence and no CORS-taint silence on real mobile. */
  graphNeeded(): boolean {
    return this.eq.on || this.fx.reverb || this.fx.echo || this.fx.chorus ||
      this.fx.eightD || this.fx.vocalRemover || this.fx.normalise ||
      this.fx.silenceSkip;
  }

  /** Build the graph only when it is actually needed. Returns true
   *  when the graph is active afterwards. */
  ensureGraphIfNeeded(): boolean {
    if (this.ready) {
      void this.resumeIfSuspended();
      return true;
    }
    if (!this.graphNeeded()) return false;
    return this.ensureGraph();
  }

  /** Current AudioContext state ('running' | 'suspended' | 'closed'),
   *  or 'none' when no graph exists (direct vanilla path). */
  ctxState(): string {
    return this.ctx ? this.ctx.state : 'none';
  }

  /** Resume a suspended context (e.g. after a user tap). Returns true
   *  when the context is running afterwards. Safe to call often. */
  async resumeIfSuspended(): Promise<boolean> {
    const ctx = this.ctx;
    if (!ctx) return false;
    if (ctx.state !== 'suspended') return ctx.state === 'running';
    try { await ctx.resume(); } catch { /* needs a gesture */ }
    const after: string = ctx.state;
    return after === 'running';
  }

  ensureGraph(): boolean {
    if (this.ready) {
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AC();
      const ctx = this.ctx;
      const src = ctx.createMediaElementSource(this.audio);
      let node: AudioNode = src;
      this.eqNodes = EQ_FREQS.map((f) => {
        const b = ctx.createBiquadFilter();
        b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.1;
        node.connect(b); node = b; return b;
      });
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;
      node.connect(this.analyser);

      // FX chain after the analyser so visuals stay pre-FX.
      let head: AudioNode = this.analyser;
      head = this.vocalStage(head);
      head = this.chorusStage(head);
      head = this.echoStage(head);
      head = this.reverbStage(head);
      // 8D panner (insert; depth 0 = centre)
      this.panner = ctx.createStereoPanner();
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0;
      this.pannerLfo = ctx.createOscillator();
      this.pannerLfo.frequency.value = this.fx.eightDSpeed;
      this.pannerLfo.connect(lfoGain); lfoGain.connect(this.panner.pan);
      this.pannerLfo.start();
      (this.panner as unknown as { _lfoGain: GainNode })._lfoGain = lfoGain;
      head.connect(this.panner); head = this.panner;
      this.compressor = ctx.createDynamicsCompressor();
      head.connect(this.compressor);
      this.master = ctx.createGain();
      this.compressor.connect(this.master);
      this.master.connect(ctx.destination);
      this.ready = true;
      this.applyEq();
      this.applyFx();
      // Vanilla parity: a context created outside a user gesture starts
      // suspended on real mobile Chrome — resume right away, and keep
      // the watchdog below as a backstop.
      if (ctx.state === 'suspended') void ctx.resume();
      this.startWatchdog();
      return true;
    } catch (e) {
      console.warn('WebAudio unavailable', e);
      return false;
    }
  }

  /** While the graph is active, watch for the silent-playing state
   *  (suspended context, or a running context with zero RMS while the
   *  timer advances). Reports via onSilent so the UI can show
   *  "Tap to enable sound"; every tick also retries resume. */
  private startWatchdog() {
    if (this.watchTimer !== null) return;
    this.watchTimer = window.setInterval(() => {
      if (!this.ready || !this.ctx || !this.analyser) return;
      const report = (blocked: boolean) => {
        if (blocked === this.watchBlocked) return;
        this.watchBlocked = blocked;
        this.onSilent?.(blocked);
      };
      if (this.audio.paused) {
        this.watchSilentTicks = 0;
        report(false);
        return;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
        report(true);
        return;
      }
      const data = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) { const d = (v - 128) / 128; sum += d * d; }
      const rms = Math.sqrt(sum / data.length);
      const advancing = this.audio.currentTime > this.watchLastCt;
      this.watchLastCt = this.audio.currentTime;
      if (rms < 0.005 && advancing && this.audio.currentTime > 3) {
        this.watchSilentTicks++;
        if (this.watchSilentTicks >= 3) report(true);
      } else {
        this.watchSilentTicks = 0;
        report(false);
      }
    }, 1000);
  }

  private wetDry(head: AudioNode, build: (input: GainNode) => AudioNode,
                 key: string): AudioNode {
    const ctx = this.ctx!;
    const input = ctx.createGain();
    const dry = ctx.createGain();
    const wet = ctx.createGain(); wet.gain.value = 0;
    const output = ctx.createGain();
    head.connect(input);
    input.connect(dry); dry.connect(output);
    const wetOut = build(input);
    wetOut.connect(wet); wet.connect(output);
    this.stages[key] = { input, wet, dry, output };
    return output;
  }

  private vocalStage(head: AudioNode): AudioNode {
    // Mid/side: L-R cancels centre-panned vocals; lowpass keeps bass.
    return this.wetDry(head, (input) => {
      const ctx = this.ctx!;
      const split = ctx.createChannelSplitter(2);
      const merge = ctx.createChannelMerger(2);
      const invR = ctx.createGain(); invR.gain.value = -1;
      const invL = ctx.createGain(); invL.gain.value = -1;
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowpass'; bass.frequency.value = 180;
      input.connect(split); input.connect(bass);
      split.connect(merge, 0, 0); split.connect(merge, 0, 1);
      split.connect(invR, 1); invR.connect(merge, 0, 0); invR.connect(merge, 0, 1);
      void invL;
      bass.connect(merge, 0, 0); bass.connect(merge, 0, 1);
      const out = ctx.createGain(); out.gain.value = 0.7;
      merge.connect(out);
      return out;
    }, 'vocal');
  }

  private chorusStage(head: AudioNode): AudioNode {
    return this.wetDry(head, (input) => {
      const ctx = this.ctx!;
      const delay = ctx.createDelay(0.1); delay.delayTime.value = 0.022;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.6;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.006;
      lfo.connect(lfoGain); lfoGain.connect(delay.delayTime); lfo.start();
      input.connect(delay);
      return delay;
    }, 'chorus');
  }

  private echoStage(head: AudioNode): AudioNode {
    return this.wetDry(head, (input) => {
      const ctx = this.ctx!;
      const delay = ctx.createDelay(2);
      delay.delayTime.value = this.fx.echoTime;
      const feedback = ctx.createGain(); feedback.gain.value = 0.35;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass'; damp.frequency.value = 3200;
      input.connect(delay);
      delay.connect(damp); damp.connect(feedback); feedback.connect(delay);
      (delay as unknown as { _tag: string })._tag = 'echoDelay';
      this.stages.echoDelayNode = delay as unknown as WetDry;
      return delay;
    }, 'echo');
  }

  private reverbStage(head: AudioNode): AudioNode {
    return this.wetDry(head, (input) => {
      const ctx = this.ctx!;
      const convolver = ctx.createConvolver();
      convolver.buffer = this.impulse(2.4, 2.2);
      input.connect(convolver);
      return convolver;
    }, 'reverb');
  }

  private impulse(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buffer;
  }

  applyEq() {
    if (!this.ready || !this.ctx) return;
    const gains = this.eq.on ? this.eq.gains : EQ_PRESETS.Flat;
    this.eqNodes.forEach((b, i) =>
      b.gain.setTargetAtTime(gains[i] || 0, this.ctx!.currentTime, 0.02));
  }

  applyFx() {
    const fx = this.fx;
    this.audio.playbackRate = fx.speed;
    const a = this.audio as HTMLAudioElement & { preservesPitch?: boolean };
    if ('preservesPitch' in a) a.preservesPitch = fx.preservePitch;
    this.enforceCap();
    if (!this.ready || !this.ctx) return;
    const t = this.ctx.currentTime;
    const set = (key: string, wet: number) => {
      const s = this.stages[key];
      if (!s) return;
      s.wet.gain.setTargetAtTime(wet, t, 0.05);
      s.dry.gain.setTargetAtTime(wet > 0 ? 1 - wet * 0.5 : 1, t, 0.05);
    };
    set('vocal', fx.vocalRemover ? 1 : 0);
    set('chorus', fx.chorus ? fx.chorusAmount : 0);
    set('echo', fx.echo ? fx.echoAmount : 0);
    set('reverb', fx.reverb ? fx.reverbAmount : 0);
    const delay = this.stages.echoDelayNode as unknown as DelayNode;
    if (delay?.delayTime) delay.delayTime.setTargetAtTime(fx.echoTime, t, 0.05);
    if (this.panner && this.pannerLfo) {
      const g = (this.panner as unknown as { _lfoGain: GainNode })._lfoGain;
      g.gain.setTargetAtTime(fx.eightD ? 0.9 : 0, t, 0.1);
      this.pannerLfo.frequency.setTargetAtTime(fx.eightDSpeed, t, 0.1);
    }
    if (this.compressor) {
      this.compressor.threshold.setTargetAtTime(fx.normalise ? -24 : 0, t, 0.05);
      this.compressor.ratio.setTargetAtTime(fx.normalise ? 8 : 1, t, 0.05);
      this.compressor.knee.setTargetAtTime(fx.normalise ? 18 : 0, t, 0.05);
    }
  }

  enforceCap() {
    const cap = this.fx.volumeCap / 100;
    if (this.audio.volume > cap) this.audio.volume = cap;
  }

  setSleep(minutes: number) {
    this.cancelSleep();
    if (minutes <= 0) return;
    this.sleepEndsAt = Date.now() + minutes * 60000;
    this.sleepBaseVolume = this.audio.volume || 1;
    this.sleepWasActive = true;
    const tick = () => {
      const left = this.sleepEndsAt - Date.now();
      if (left <= 0) {
        this.sleepWasActive = false;
        this.audio.pause();
        this.restoreMaster();
        this.sleepEndsAt = 0;
        this.onSleepEnd?.();
        return;
      }
      if (left < 10000) {
        const f = Math.max(0, left / 10000);
        if (this.master && this.ctx) {
          this.master.gain.setTargetAtTime(f, this.ctx.currentTime, 0.2);
        } else {
          // Direct (vanilla) path: no master gain — fade the element.
          this.audio.volume = f * this.sleepBaseVolume;
        }
      }
      this.sleepTimer = window.setTimeout(tick, 500);
    };
    tick();
  }

  cancelSleep() {
    if (this.sleepTimer) window.clearTimeout(this.sleepTimer);
    this.sleepTimer = null;
    this.sleepEndsAt = 0;
    if (this.sleepWasActive) {
      this.sleepWasActive = false;
      this.restoreMaster();
    }
  }

  private restoreMaster() {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(1, this.ctx.currentTime, 0.1);
    } else if (this.sleepBaseVolume > 0) {
      this.audio.volume = this.sleepBaseVolume;
    }
  }

  /** Call on timeupdate; returns true when a silence skip happened. */
  checkSilence(): boolean {
    if (!this.fx.silenceSkip || !this.analyser || this.audio.paused) {
      this.silenceSince = 0;
      return false;
    }
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) { const d = (v - 128) / 128; sum += d * d; }
    const rms = Math.sqrt(sum / data.length);
    const nearEnd = this.audio.duration &&
      this.audio.currentTime > this.audio.duration - 8;
    if (rms < 0.01 && !nearEnd && this.audio.currentTime > 3) {
      if (!this.silenceSince) this.silenceSince = Date.now();
      if (Date.now() - this.silenceSince > 2500 && this.silenceSkips < 3) {
        this.silenceSkips++;
        this.silenceSince = 0;
        this.audio.currentTime += 5;
        return true;
      }
    } else {
      this.silenceSince = 0;
    }
    return false;
  }

  resetTrackCounters() { this.silenceSkips = 0; this.silenceSince = 0; }
}
