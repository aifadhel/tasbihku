import { t } from './i18n.js';
import { getAudioContextCtor, playSynthWithContext, runCelebrationTones, runMilestoneFeedback } from './media-tones.js';
import { saveState, state } from './store.js';

interface SoundConfig {
  defines: Record<string, [number, number]>;
}

let audioCtx: AudioContext | null = null;
let soundBuffer: AudioBuffer | null = null;
let soundConfig: SoundConfig | null = null;
let validSoundKeys: string[] = [];
let soundSystemFailed = false;
let soundHintTimeout: ReturnType<typeof setTimeout> | null = null;

export const isSoundSystemFailed = (): boolean => soundSystemFailed;

export async function initSoundSystem(): Promise<void> {
  if (audioCtx || soundSystemFailed || typeof window === 'undefined') return;
  try {
    const AudioContextCtor = getAudioContextCtor();
    if (!AudioContextCtor) {
      soundSystemFailed = true;
      updateSoundToggleUI(false, 'unsupported');
      return;
    }
    audioCtx = new AudioContextCtor();
    const [configRes, audioRes] = await Promise.all([fetch('./config.json'), fetch('./sound.ogg')]);
    soundConfig = (await configRes.json()) as SoundConfig;
    soundBuffer = await audioCtx.decodeAudioData(await audioRes.arrayBuffer());
    validSoundKeys = Object.keys(soundConfig.defines).filter((k) => {
      const n = Number.parseInt(k, 10);
      return n >= 1 && n <= 40;
    });
    if (validSoundKeys.length === 0) validSoundKeys = Object.keys(soundConfig.defines);
  } catch (err) {
    console.error('Audio system failed to load:', err);
    soundSystemFailed = true;
    updateSoundToggleUI(false, 'blocked');
  }
}

export function playTapSound(): void {
  if (!state.soundEnabled) return;
  if (!audioCtx) void initSoundSystem();
  if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch(() => {
      soundSystemFailed = true;
      updateSoundToggleUI(false, 'blocked');
    });
  }
  const randomId = validSoundKeys[Math.floor(Math.random() * validSoundKeys.length)];
  const range = randomId ? soundConfig?.defines[randomId] : undefined;
  if (!audioCtx || !soundBuffer || !range) {
    playSynthesizedTone(520, 0.04, 'sine');
    return;
  }
  const source = audioCtx.createBufferSource();
  source.buffer = soundBuffer;
  source.connect(audioCtx.destination);
  source.start(0, range[0] / 1000, range[1] / 1000);
}

export function updateSoundToggleUI(_enabled: boolean, status: 'ok' | 'blocked' | 'unsupported' = 'ok'): void {
  if (typeof document === 'undefined') return;
  const toggleEl = document.getElementById('toggle-sound') as HTMLInputElement | null;
  const hintEl = document.getElementById('sound-device-hint');
  if (!toggleEl) return;
  if (status === 'blocked' || status === 'unsupported') {
    toggleEl.checked = false;
    state.soundEnabled = false;
    if (hintEl) {
      hintEl.textContent = status === 'unsupported' ? t('hint_audio_unsupported') : t('hint_audio_blocked');
      hintEl.style.display = 'block';
    }
    saveState();
  } else if (hintEl) hintEl.style.display = 'none';
}

export const isVibrationSupported = (): boolean => typeof navigator !== 'undefined' && 'vibrate' in navigator;

export function applyVibrationCapability(): void {
  if (typeof document === 'undefined') return;
  const vibRowEl = document.getElementById('vibration-setting-row');
  if (!vibRowEl) return;
  if (!isVibrationSupported()) {
    vibRowEl.style.display = 'none';
    state.vibrationEnabled = false;
    saveState();
  } else vibRowEl.style.display = 'flex';
}

export function showSoundHint(): void {
  if (typeof document === 'undefined') return;
  const hintEl = document.getElementById('sound-device-hint');
  if (!hintEl) return;
  if (soundHintTimeout !== null) clearTimeout(soundHintTimeout);
  hintEl.textContent = t('hint_audio_volume');
  hintEl.style.display = 'block';
  soundHintTimeout = setTimeout(() => {
    hintEl.style.display = 'none';
  }, 5000);
}

export function vibrate(pattern: number | number[] = 15): void {
  if (!state.vibrationEnabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } };
  if (nav.userActivation && !nav.userActivation.hasBeenActive) return;
  navigator.vibrate(pattern);
}

export function playSynthesizedTone(frequency = 520, duration = 0.05, type: OscillatorType = 'sine'): void {
  if (!state.soundEnabled) return;
  playSynthWithContext(
    audioCtx,
    (next) => {
      audioCtx = next;
    },
    frequency,
    duration,
    type
  );
}

export function playCelebrationTones(): void {
  if (state.soundEnabled) runCelebrationTones(playSynthesizedTone);
}

export function triggerMilestoneFeedback(count: number, targetLimit = 0): void {
  runMilestoneFeedback(count, targetLimit, {
    vibrate,
    playCelebration: playCelebrationTones,
    playTone: playSynthesizedTone,
    playTap: playTapSound
  });
}

export function initAudioUnlock(): void {
  if (typeof document === 'undefined') return;
  document.addEventListener(
    'click',
    () => {
      if (!audioCtx) void initSoundSystem();
    },
    { once: true }
  );
}
