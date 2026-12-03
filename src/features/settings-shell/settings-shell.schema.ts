import * as v from 'valibot';

export const SettingsShellSchema = v.object({
  oledMode: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'OLED Dark Mode', control: 'switch', group: 'appearance', bindable: true }
    })
  ),
  language: v.pipe(
    v.picklist(['id', 'en']),
    v.metadata({
      ui: {
        label: 'Language',
        control: 'select',
        group: 'appearance',
        options: [
          { value: 'id', label: 'Bahasa Indonesia' },
          { value: 'en', label: 'English' }
        ]
      }
    })
  ),
  arabicFontSize: v.pipe(
    v.number(),
    v.minValue(1.5),
    v.maxValue(4.5),
    v.metadata({
      ui: {
        label: 'Arabic Font Size',
        control: 'slider',
        min: 1.5,
        max: 4.5,
        step: 0.1,
        group: 'appearance',
        bindable: true
      }
    })
  ),
  soundEnabled: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Tap Sound', control: 'switch', group: 'feedback' }
    })
  ),
  vibrationEnabled: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Haptic Vibration', control: 'switch', group: 'feedback' }
    })
  ),
  vibrationInterval: v.pipe(
    v.number(),
    v.minValue(0),
    v.maxValue(100),
    v.metadata({
      ui: { label: 'Vibration Interval', control: 'number', min: 0, max: 100, step: 1, group: 'feedback' }
    })
  ),
  keepScreenOn: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Keep Screen On', control: 'switch', group: 'device' }
    })
  )
});

export type SettingsShellPrefs = v.InferOutput<typeof SettingsShellSchema>;
