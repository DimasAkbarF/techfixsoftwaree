"use client";

/**
 * Synthesizer nada dering telepon klasik ("trrring-trrring... jeda... trrring-trrring")
 * menggunakan Web Audio API murni (tanpa file .mp3 eksternal).
 */
class CallRingtonePlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private ringing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private schedulePhoneTrill(ctx: AudioContext, startTime: number, duration: number): void {
    // Dual-frequency telephone ring (440Hz + 480Hz) dimodulasi 20Hz seperti dering telepon sungguhan
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.linearRampToValueAtTime(0.28, startTime + 0.03);
    masterGain.gain.setValueAtTime(0.28, startTime + duration - 0.04);
    masterGain.gain.linearRampToValueAtTime(0.0001, startTime + duration);

    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(0.5, startTime);
    modGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(20, startTime);
    lfoGain.gain.setValueAtTime(0.5, startTime);
    lfo.connect(lfoGain);
    lfoGain.connect(modGain.gain);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(440, startTime);
    osc2.frequency.setValueAtTime(480, startTime);
    osc1.connect(modGain);
    osc2.connect(modGain);

    lfo.start(startTime);
    osc1.start(startTime);
    osc2.start(startTime);

    const stopAt = startTime + duration + 0.02;
    lfo.stop(stopAt);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  public playOnce(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") {
      return false;
    }

    const now = ctx.currentTime;
    // Pola double-ring telepon klasik: 0.45s ring -> 0.18s jeda -> 0.45s ring
    this.schedulePhoneTrill(ctx, now, 0.45);
    this.schedulePhoneTrill(ctx, now + 0.63, 0.45);
    return true;
  }

  public startLoop(): boolean {
    if (this.ringing) return true;
    this.ringing = true;
    const played = this.playOnce();

    this.timer = window.setInterval(() => {
      if (!this.ringing) return;
      this.playOnce();
    }, 2400);

    return played;
  }

  public stop(): void {
    this.ringing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public isRinging(): boolean {
    return this.ringing;
  }
}

export const callRingtone = new CallRingtonePlayer();
