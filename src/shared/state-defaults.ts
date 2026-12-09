import type { CustomDzikir, DzikirPage, Habit, HabitRepetitionEntry } from './state.schema.js';

export interface AppState {
  freeCount: number;
  targetLimit: number;
  customList: CustomDzikir[];
  customAzkar: Record<string, unknown>[];
  guidedData: Record<string, DzikirPage[]>;
  guidedDataVersion: number;
  keepScreenOn: boolean;
  oledMode: boolean;
  userName: string;
  activityLog: string[];
  playerType: string | null;
  playerId: string | number | null;
  playerIndex: number;
  playerCount: number;
  arabicFontSize: number;
  appMode: 'tasbih' | 'habit';
  habits: Habit[];
  habitRepetitions: Record<string, Record<string, HabitRepetitionEntry>>;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  vibrationInterval: number;
  pagiReminderEnabled: boolean;
  pagiReminderTime: string;
  petangReminderEnabled: boolean;
  petangReminderTime: string;
  istiqamahGrace: boolean;
  language: 'id' | 'en';
  lastOpenedDate?: string;
  themeProfile?: {
    preset?: string;
    tokens?: Record<string, number>;
    customCss?: string;
  };
}

export const DEFAULT_STATE: AppState = {
  freeCount: 0,
  targetLimit: 0,
  customList: [],
  customAzkar: [],
  guidedData: {},
  guidedDataVersion: 3,
  keepScreenOn: false,
  oledMode: false,
  userName: 'SaudaraKu',
  activityLog: [],
  playerType: null,
  playerId: null,
  playerIndex: 0,
  playerCount: 0,
  arabicFontSize: 2.5,
  appMode: 'tasbih',
  habits: [],
  habitRepetitions: {},
  soundEnabled: true,
  vibrationEnabled: true,
  vibrationInterval: 0,
  pagiReminderEnabled: false,
  pagiReminderTime: '06:00',
  petangReminderEnabled: false,
  petangReminderTime: '16:00',
  istiqamahGrace: true,
  language: 'id',
  lastOpenedDate: undefined,
  themeProfile: undefined
};
