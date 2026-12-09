import { validatePersistedState } from './state.schema.js';

/**
 * State hydration defaults and backward-compatible schema migrations.
 */
export function migrateLoadedState(rawState: Record<string, unknown>): void {
  if (typeof rawState.keepScreenOn === 'undefined') rawState.keepScreenOn = false;
  if (typeof rawState.oledMode === 'undefined') rawState.oledMode = false;
  if (typeof rawState.soundEnabled === 'undefined') rawState.soundEnabled = true;
  if (typeof rawState.vibrationEnabled === 'undefined') rawState.vibrationEnabled = true;
  if (typeof rawState.vibrationInterval === 'undefined') rawState.vibrationInterval = 0;
  if (typeof rawState.arabicFontSize === 'undefined') rawState.arabicFontSize = 2.5;
  if (typeof rawState.userName === 'undefined' || rawState.userName === '') rawState.userName = 'SaudaraKu';
  if (typeof rawState.quoteCollapsed !== 'undefined') delete rawState.quoteCollapsed;
  if (typeof rawState.dashboardMode !== 'undefined') delete rawState.dashboardMode;
  if (typeof rawState.stopwatch !== 'undefined') delete rawState.stopwatch;
  if (typeof rawState.timer !== 'undefined') delete rawState.timer;
  if (typeof rawState.targetLimit === 'undefined') rawState.targetLimit = 0;
  if (!Array.isArray(rawState.customAzkar)) rawState.customAzkar = [];
  if (!Array.isArray(rawState.activityLog)) rawState.activityLog = [];
  if (!rawState.guidedData || typeof rawState.guidedData !== 'object') rawState.guidedData = {};

  const guidedData = rawState.guidedData as Record<string, unknown[]>;
  const guidedVer = typeof rawState.guidedDataVersion === 'number' ? rawState.guidedDataVersion : 0;
  if (guidedVer < 3) {
    if (Array.isArray(guidedData.pagi) && guidedData.pagi.length <= 10) delete guidedData.pagi;
    if (Array.isArray(guidedData.petang) && guidedData.petang.length <= 10) delete guidedData.petang;
    if (Array.isArray(guidedData.wirid) && guidedData.wirid.length <= 7) delete guidedData.wirid;
    rawState.guidedDataVersion = 3;
  }

  if (typeof rawState.appMode === 'undefined') rawState.appMode = 'tasbih';
  if (!Array.isArray(rawState.habits)) rawState.habits = [];
  if (typeof rawState.habitRepetitions !== 'object' || rawState.habitRepetitions === null) {
    rawState.habitRepetitions = {};
  }
  if (typeof rawState.pagiReminderEnabled === 'undefined') rawState.pagiReminderEnabled = false;
  if (typeof rawState.pagiReminderTime === 'undefined') rawState.pagiReminderTime = '06:00';
  if (typeof rawState.petangReminderEnabled === 'undefined') rawState.petangReminderEnabled = false;
  if (typeof rawState.petangReminderTime === 'undefined') rawState.petangReminderTime = '16:00';
  if (typeof rawState.istiqamahGrace === 'undefined') rawState.istiqamahGrace = true;

  const habits = rawState.habits as Record<string, unknown>[];
  for (const habit of habits) {
    if (typeof habit.scheduleType === 'undefined') habit.scheduleType = 'daily';
    if (typeof habit.scheduleDays === 'undefined') habit.scheduleDays = [0, 1, 2, 3, 4, 5, 6];
    if (typeof habit.weeklyTarget === 'undefined') habit.weeklyTarget = 3;
    if (typeof habit.intervalDays === 'undefined') habit.intervalDays = 2;
    if (typeof habit.anchorDate === 'undefined') {
      const d = typeof habit.createdAt === 'number' ? new Date(habit.createdAt) : new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      habit.anchorDate = `${year}-${month}-${date}`;
    }
    if (typeof habit.reminderEnabled === 'undefined') habit.reminderEnabled = false;
    if (typeof habit.reminderTime === 'undefined') habit.reminderTime = '08:00';
    if (typeof habit.isNumerical === 'undefined') habit.isNumerical = false;
    if (typeof habit.targetValue === 'undefined') habit.targetValue = habit.isNumerical ? 100 : 1;
    if (typeof habit.targetUnit === 'undefined') habit.targetUnit = 'kali';
    if (typeof habit.routineSection === 'undefined') habit.routineSection = 'anytime';
    if (typeof habit.linkedDzikirId === 'undefined') habit.linkedDzikirId = null;
    if (typeof habit.currentStreak === 'undefined') habit.currentStreak = 0;
    if (typeof habit.bestStreak === 'undefined') habit.bestStreak = 0;
    if (typeof habit.strengthScore === 'undefined') habit.strengthScore = 0;
  }

  const habitReps = rawState.habitRepetitions as Record<string, unknown>;
  for (const habitId of Object.keys(habitReps)) {
    const reps = habitReps[habitId];
    if (Array.isArray(reps)) {
      const migratedReps: Record<string, { value: number; note: string }> = {};
      const habit = habits.find((h) => h.id === habitId);
      const defaultVal = typeof habit?.targetValue === 'number' ? habit.targetValue : 1;
      for (const dateStr of reps) {
        if (typeof dateStr === 'string') migratedReps[dateStr] = { value: defaultVal, note: '' };
      }
      habitReps[habitId] = migratedReps;
    }
  }

  const log = rawState.activityLog as string[];
  if (log.length > 400) rawState.activityLog = log.slice(-400);

  rawState.playerType = null;
  rawState.playerId = null;
  rawState.playerIndex = 0;
  rawState.playerCount = 0;

  if (Array.isArray(rawState.customList)) {
    rawState.customList = (rawState.customList as Record<string, unknown>[]).map((item) => {
      if (Array.isArray(item.pages)) return item;
      return {
        id: item.id || Date.now() + Math.random(),
        name: item.name || 'Custom Dzikir',
        pages: [
          {
            id: Date.now() + Math.random(),
            arabic: '',
            latin: '',
            translation: '',
            reference: '',
            target: typeof item.target === 'number' ? item.target : 33
          }
        ]
      };
    });
  }

  if (rawState.themeProfile && typeof rawState.themeProfile === 'object') {
    const tp = rawState.themeProfile as Record<string, unknown>;
    if (!tp.modes && (tp.preset !== undefined || tp.tokens !== undefined || tp.customCss !== undefined)) {
      const legacy: Record<string, unknown> = {};
      if (typeof tp.preset === 'string') legacy.preset = tp.preset;
      if (tp.tokens && typeof tp.tokens === 'object') legacy.tokens = tp.tokens;
      if (typeof tp.customCss === 'string') legacy.customCss = tp.customCss;
      rawState.themeProfile = { modes: { tasbih: legacy } };
    }
  }

  const todayStr = new Date().toLocaleDateString('en-CA');
  if (typeof rawState.lastOpenedDate === 'string' && rawState.lastOpenedDate !== todayStr) {
    rawState.freeCount = 0;
  }
  rawState.lastOpenedDate = todayStr;
}

export interface HydrationResult {
  state: Record<string, unknown>;
  quarantined: boolean;
}

export function hydrateAndValidateState(rawInput: unknown, defaults: Record<string, unknown>): HydrationResult {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { state: { ...defaults }, quarantined: true };
  }
  const preCheck = validatePersistedState(rawInput);
  if (!preCheck.ok) {
    return { state: { ...defaults }, quarantined: true };
  }
  const merged: Record<string, unknown> = { ...defaults, ...preCheck.data };
  migrateLoadedState(merged);
  return { state: merged, quarantined: false };
}
