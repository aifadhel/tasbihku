import type { VNode } from 'preact';
import * as v from 'valibot';

export type UiFieldMeta = {
  label: string;
  labelKey?: string;
  control: 'switch' | 'slider' | 'select' | 'number' | 'time';
  min?: number;
  max?: number;
  step?: number;
  group?: string;
  groupKey?: string;
  unit?: string;
  bindable?: boolean;
  options?: Array<{ value: string; label: string }>;
};
type FieldDesc = { key: string; ui: UiFieldMeta };
type AnyObj = v.ObjectSchema<v.ObjectEntries, undefined>;

export function extractSchemaFields(schema: AnyObj): FieldDesc[] {
  return Object.entries(schema.entries).flatMap(([key, entry]) => {
    const meta = v.getMetadata(entry as v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>) as { ui?: UiFieldMeta };
    return meta?.ui?.label && meta.ui.control ? [{ key, ui: meta.ui }] : [];
  });
}

export type SchemaFormProps<T extends Record<string, unknown>> = {
  schema: AnyObj;
  value: T;
  onChange: (next: T) => void;
  idPrefix?: string;
  translate?: (key: string) => string;
};

function renderControl(
  id: string,
  ui: UiFieldMeta,
  rawVal: unknown,
  tr: (k: string) => string,
  onCommit: (next: unknown) => void
): VNode {
  const labelText = ui.labelKey ? tr(ui.labelKey) : ui.label;
  if (ui.control === 'switch') {
    return (
      <div class="menu-row schema-toggle-row">
        <label class="label-medium" for={id}>
          {labelText}
        </label>
        <label class="switch">
          <input
            id={id}
            type="checkbox"
            checked={Boolean(rawVal)}
            onChange={(e) => onCommit((e.currentTarget as HTMLInputElement).checked)}
          />
          <span class="slider" />
        </label>
      </div>
    );
  }
  const isSlider = ui.control === 'slider';
  const isNum = ui.control === 'number' || isSlider;
  const numVal = typeof rawVal === 'number' ? rawVal : (ui.min ?? 0);
  const span = (ui.max ?? 100) - (ui.min ?? 0);
  const pct = span > 0 ? `${Math.max(0, Math.min(100, ((numVal - (ui.min ?? 0)) / span) * 100)).toFixed(1)}%` : '0%';
  const dec = ui.step && ui.step < 1 ? Math.min(2, String(ui.step).split('.')[1]?.length ?? 0) : 0;
  const valText = `${dec > 0 ? numVal.toFixed(dec) : Math.round(numVal)}${ui.unit ?? ''}`;
  const onVal = (e: Event) => {
    const s = (e.currentTarget as HTMLInputElement).value;
    onCommit(isNum ? Number(s) : s);
  };
  return (
    <div class="schema-field">
      <div class="schema-field-head">
        <label class="label-medium" for={id}>
          {labelText}
        </label>
        {isSlider && <span class="menu-slider-value">{valText}</span>}
      </div>
      {ui.control === 'select' ? (
        <select
          id={id}
          class="schema-select"
          value={String(rawVal ?? '')}
          onChange={(e) => onCommit((e.currentTarget as HTMLSelectElement).value)}
        >
          {(ui.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : isSlider ? (
        <input
          id={id}
          type="range"
          class="m3-slider"
          min={ui.min}
          max={ui.max}
          step={ui.step}
          value={numVal}
          aria-valuetext={valText}
          style={{ '--slider-pct': pct } as Record<string, string>}
          onInput={onVal}
        />
      ) : (
        <input
          id={id}
          type={ui.control === 'number' ? 'number' : 'time'}
          class="schema-input"
          min={isNum ? ui.min : undefined}
          max={isNum ? ui.max : undefined}
          step={isNum ? ui.step : undefined}
          value={isNum ? numVal : String(rawVal ?? '')}
          onInput={onVal}
        />
      )}
    </div>
  );
}

export function SchemaForm<T extends Record<string, unknown>>(props: SchemaFormProps<T>): VNode {
  const { schema, value, onChange, idPrefix = 'schema-field', translate } = props;
  const tr = translate ?? ((k: string) => k);
  const groups = new Map<string, { title: string; fields: FieldDesc[] }>();
  for (const field of extractSchemaFields(schema)) {
    const g = field.ui.group || 'general';
    const existing = groups.get(g);
    const title = field.ui.groupKey ? tr(field.ui.groupKey) : g;
    if (existing) existing.fields.push(field);
    else groups.set(g, { title, fields: [field] });
  }
  const commit = (key: string, nextVal: unknown): void => {
    const parsed = v.safeParse(schema, { ...value, [key]: nextVal });
    if (parsed.success) onChange(parsed.output as T);
  };
  return (
    <div class="schema-form">
      {Array.from(groups.entries()).map(([groupName, { title, fields }]) => (
        <fieldset key={groupName} class="schema-group">
          <legend class="label-medium schema-group-title">{title}</legend>
          {fields.map(({ key, ui }) => (
            <div key={key}>{renderControl(`${idPrefix}-${key}`, ui, value[key], tr, (val) => commit(key, val))}</div>
          ))}
        </fieldset>
      ))}
    </div>
  );
}
