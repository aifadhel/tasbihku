interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export function getAudioContextCtor(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
}

export function playSynthWithContext(
  ctx: AudioContext | null,
  setCtx: (next: AudioContext) => void,
  frequency = 520,
  duration = 0.05,
  type: OscillatorType = 'sine'
): void {
  if (typeof window === 'undefined') return;
  let active = ctx;
  if (!active) {
    try {
      const AudioContextCtor = getAudioContextCtor();
      if (!AudioContextCtor) return;
      active = new AudioContextCtor();
      setCtx(active);
    } catch {
      return;
    }
  }
  if (active.state === 'suspended') active.resume().catch(() => {});
  try {
    const osc = active.createOscillator();
    const gain = active.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, active.currentTime);
    gain.gain.setValueAtTime(0.18, active.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, active.currentTime + duration);
    osc.connect(gain);
    gain.connect(active.destination);
    osc.start();
    osc.stop(active.currentTime + duration);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function runCelebrationTones(playTone: (freq: number, dur: number, type: OscillatorType) => void): void {
  for (const [idx, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) {
    setTimeout(() => playTone(freq, 0.12, 'sine'), idx * 110);
  }
}

export function runMilestoneFeedback(
  count: number,
  targetLimit: number,
  hooks: {
    vibrate: (pattern?: number | number[]) => void;
    playCelebration: () => void;
    playTone: (freq: number, dur: number, type: OscillatorType) => void;
    playTap: () => void;
  }
): void {
  if (targetLimit > 0 && count > 0 && count % targetLimit === 0) {
    hooks.vibrate([80, 50, 80, 50, 150]);
    hooks.playCelebration();
  } else if (count > 0 && (count % 33 === 0 || count % 100 === 0)) {
    hooks.vibrate([40, 50, 40]);
    hooks.playTone(880, 0.08, 'triangle');
  } else {
    hooks.vibrate(15);
    hooks.playTap();
  }
}
