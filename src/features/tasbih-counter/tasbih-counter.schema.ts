import * as v from 'valibot';

export const TasbihCounterSchema = v.object({
  targetLimit: v.pipe(
    v.number(),
    v.minValue(0),
    v.maxValue(99999),
    v.metadata({
      ui: { label: 'Target Count', control: 'number', min: 0, max: 99999, step: 1, group: 'counter', bindable: true }
    })
  )
});

export type TasbihCounterPrefs = v.InferOutput<typeof TasbihCounterSchema>;
