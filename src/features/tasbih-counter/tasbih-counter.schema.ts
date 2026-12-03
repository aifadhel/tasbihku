import * as v from 'valibot';

export const TasbihCounterSchema = v.object({
  targetLimit: v.pipe(
    v.number(),
    v.minValue(0),
    v.maxValue(99999),
    v.metadata({
      ui: { label: 'Target Count', control: 'number', min: 0, max: 99999, step: 1, group: 'counter', bindable: true }
    })
  ),
  dashboardMode: v.pipe(
    v.picklist(['counting', 'stopwatch', 'timer']),
    v.metadata({
      ui: {
        label: 'Default Counter Mode',
        control: 'select',
        group: 'counter',
        options: [
          { value: 'counting', label: 'Counting' },
          { value: 'stopwatch', label: 'Stopwatch' },
          { value: 'timer', label: 'Timer' }
        ]
      }
    })
  ),
  timerDefaultMinutes: v.pipe(
    v.number(),
    v.minValue(1),
    v.maxValue(120),
    v.metadata({
      ui: { label: 'Default Timer (min)', control: 'slider', min: 1, max: 120, step: 1, group: 'timer' }
    })
  )
});

export type TasbihCounterPrefs = v.InferOutput<typeof TasbihCounterSchema>;
