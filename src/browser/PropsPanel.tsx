import { For } from 'solid-js';
import type { ArgType } from '../types/index.js';

interface Props {
  argTypes: ArgType[];
  values: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
}

export default function PropsPanel(props: Props) {
  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{ 'font-size': '13px', 'font-weight': 'bold', 'margin-bottom': '12px', color: '#333' }}>
        Props
      </h3>
      <div
        style={{
          display: 'grid',
          'grid-template-columns': 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '12px',
        }}
      >
        <For each={props.argTypes}>
          {(arg) => (
            <div style={{ display: 'flex', 'flex-direction': 'column', gap: '4px' }}>
              <label style={{ 'font-size': '12px', color: '#666' }}>{arg.name}</label>
              {renderControl(arg, props.values[arg.name] ?? arg.defaultValue, (v) =>
                props.onChange(arg.name, v)
              )}
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

function renderControl(arg: ArgType, value: unknown, onChange: (v: unknown) => void) {
  const baseStyle = {
    padding: '6px 8px',
    border: '1px solid #ddd',
    'border-radius': '4px',
    'font-size': '13px',
    width: '100%',
  };

  switch (arg.control.type) {
    case 'text':
      return (
        <input
          type="text"
          value={String(value ?? '')}
          onInput={(e) => onChange(e.currentTarget.value)}
          style={baseStyle}
        />
      );
    case 'number':
      return (
        <input
          type="number"
          value={Number(value ?? 0)}
          min={arg.control.min}
          max={arg.control.max}
          step={arg.control.step ?? 1}
          onInput={(e) => onChange(Number(e.currentTarget.value))}
          style={baseStyle}
        />
      );
    case 'boolean':
      return (
        <label style={{ display: 'flex', 'align-items': 'center', gap: '6px', 'font-size': '13px' }}>
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.currentTarget.checked)} />
          {String(value)}
        </label>
      );
    case 'select':
      return (
        <select value={String(value ?? '')} onChange={(e) => onChange(e.currentTarget.value)} style={baseStyle}>
          <For each={arg.control.options}>
            {(opt) => (
              <option value={opt} selected={opt === value}>
                {opt}
              </option>
            )}
          </For>
        </select>
      );
    case 'range':
      return (
        <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
          <input
            type="range"
            value={Number(value ?? 0)}
            min={arg.control.min ?? 0}
            max={arg.control.max ?? 100}
            step={arg.control.step ?? 1}
            onInput={(e) => onChange(Number(e.currentTarget.value))}
            style={{ flex: 1 }}
          />
          <span style={{ 'font-size': '12px', color: '#666', width: '40px', 'text-align': 'right' }}>
            {Number(value ?? 0)}
          </span>
        </div>
      );
    default:
      return <div style={{ 'font-size': '12px', color: '#999' }}>Unsupported control type</div>;
  }
}
