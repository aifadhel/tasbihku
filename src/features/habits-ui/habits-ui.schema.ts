import * as v from 'valibot';

export const HabitsUiSchema = v.object({
  istiqamahGrace: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Istiqamah Grace Period', control: 'switch', group: 'streak', bindable: true }
    })
  ),
  pagiReminderEnabled: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Morning Dzikir Reminder', control: 'switch', group: 'reminders' }
    })
  ),
  pagiReminderTime: v.pipe(
    v.string(),
    v.metadata({
      ui: { label: 'Morning Reminder Time', control: 'time', group: 'reminders' }
    })
  ),
  petangReminderEnabled: v.pipe(
    v.boolean(),
    v.metadata({
      ui: { label: 'Evening Dzikir Reminder', control: 'switch', group: 'reminders' }
    })
  ),
  petangReminderTime: v.pipe(
    v.string(),
    v.metadata({
      ui: { label: 'Evening Reminder Time', control: 'time', group: 'reminders' }
    })
  )
});

export type HabitsUiPrefs = v.InferOutput<typeof HabitsUiSchema>;
