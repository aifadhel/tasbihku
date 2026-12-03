import * as v from 'valibot';

export const LocalizedTextSchema = v.union([
  v.string(),
  v.looseObject({
    id: v.optional(v.string()),
    en: v.optional(v.string())
  })
]);

export const DzikirPageSchema = v.looseObject({
  id: v.optional(v.union([v.string(), v.number()])),
  arabic: v.optional(v.string(), ''),
  latin: v.optional(v.string(), ''),
  translation: v.optional(LocalizedTextSchema, ''),
  reference: v.optional(LocalizedTextSchema, ''),
  target: v.optional(v.number(), 1)
});

export const CustomDzikirSchema = v.looseObject({
  id: v.union([v.string(), v.number()]),
  name: v.optional(LocalizedTextSchema, 'Custom Dzikir'),
  target: v.optional(v.number()),
  pages: v.optional(v.array(DzikirPageSchema))
});

export const HabitRepetitionEntrySchema = v.looseObject({
  value: v.optional(v.number(), 0),
  note: v.optional(v.string(), ''),
  skipped: v.optional(v.boolean())
});

export const HabitSchema = v.looseObject({
  id: v.string(),
  name: v.optional(v.string(), ''),
  scheduleType: v.optional(v.picklist(['daily', 'weekly', 'specific', 'interval']), 'daily'),
  scheduleDays: v.optional(v.array(v.number()), [0, 1, 2, 3, 4, 5, 6]),
  weeklyTarget: v.optional(v.number(), 3),
  intervalDays: v.optional(v.number(), 2),
  anchorDate: v.optional(v.string()),
  createdAt: v.optional(v.number()),
  reminderEnabled: v.optional(v.boolean(), false),
  reminderTime: v.optional(v.string(), '08:00'),
  isNumerical: v.optional(v.boolean(), false),
  targetValue: v.optional(v.number(), 1),
  targetUnit: v.optional(v.string(), 'kali'),
  routineSection: v.optional(v.string(), 'anytime'),
  linkedDzikirId: v.optional(v.nullable(v.string()), null),
  archived: v.optional(v.boolean(), false),
  currentStreak: v.optional(v.number(), 0),
  bestStreak: v.optional(v.number(), 0),
  strengthScore: v.optional(v.number(), 0)
});

export const StopwatchStateSchema = v.looseObject({
  running: v.optional(v.boolean(), false),
  startTime: v.optional(v.nullable(v.number()), null),
  elapsedTime: v.optional(v.number(), 0)
});

export const TimerStateSchema = v.looseObject({
  running: v.optional(v.boolean(), false),
  targetDuration: v.optional(v.nullable(v.number()), null),
  remainingTime: v.optional(v.nullable(v.number()), null)
});

export const PersistedStateSchema = v.looseObject({
  freeCount: v.optional(v.number()),
  targetLimit: v.optional(v.number()),
  customList: v.optional(v.array(CustomDzikirSchema)),
  customAzkar: v.optional(v.array(v.looseObject({}))),
  guidedData: v.optional(v.record(v.string(), v.array(DzikirPageSchema))),
  guidedDataVersion: v.optional(v.number()),
  keepScreenOn: v.optional(v.boolean()),
  oledMode: v.optional(v.boolean()),
  userName: v.optional(v.string()),
  activityLog: v.optional(v.array(v.string())),
  playerType: v.optional(v.nullable(v.string())),
  playerId: v.optional(v.nullable(v.union([v.string(), v.number()]))),
  playerIndex: v.optional(v.number()),
  playerCount: v.optional(v.number()),
  dashboardMode: v.optional(v.picklist(['counting', 'stopwatch', 'timer'])),
  arabicFontSize: v.optional(v.number()),
  stopwatch: v.optional(StopwatchStateSchema),
  timer: v.optional(TimerStateSchema),
  appMode: v.optional(v.picklist(['tasbih', 'habit'])),
  habits: v.optional(v.array(HabitSchema)),
  habitRepetitions: v.optional(
    v.record(v.string(), v.union([v.array(v.string()), v.record(v.string(), HabitRepetitionEntrySchema)]))
  ),
  soundEnabled: v.optional(v.boolean()),
  vibrationEnabled: v.optional(v.boolean()),
  vibrationInterval: v.optional(v.number()),
  pagiReminderEnabled: v.optional(v.boolean()),
  pagiReminderTime: v.optional(v.string()),
  petangReminderEnabled: v.optional(v.boolean()),
  petangReminderTime: v.optional(v.string()),
  istiqamahGrace: v.optional(v.boolean()),
  language: v.optional(v.picklist(['id', 'en'])),
  lastOpenedDate: v.optional(v.string()),
  themeProfile: v.optional(
    v.looseObject({
      preset: v.optional(v.string()),
      tokens: v.optional(v.record(v.string(), v.number())),
      customCss: v.optional(v.string())
    })
  )
});

export type LocalizedText = v.InferOutput<typeof LocalizedTextSchema>;
export type DzikirPage = v.InferOutput<typeof DzikirPageSchema>;
export type CustomDzikir = v.InferOutput<typeof CustomDzikirSchema>;
export type HabitRepetitionEntry = v.InferOutput<typeof HabitRepetitionEntrySchema>;
export type Habit = v.InferOutput<typeof HabitSchema>;
export type StopwatchState = v.InferOutput<typeof StopwatchStateSchema>;
export type TimerState = v.InferOutput<typeof TimerStateSchema>;

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; issues: unknown[] };

export function validatePersistedState(input: unknown): ValidationResult<Record<string, unknown>> {
  const parsed = v.safeParse(PersistedStateSchema, input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.issues };
  }
  return { ok: true, data: parsed.output as Record<string, unknown> };
}

export function validateBackupPayload(input: unknown): ValidationResult<Record<string, unknown>> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, issues: [{ message: 'Backup payload must be a JSON object' }] };
  }
  return validatePersistedState(input);
}
