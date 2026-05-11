import type { StoryModule } from '../../types/index.js';

const MyButton = (props: { label: string; variant: 'primary' | 'secondary'; disabled: boolean }) => {
  return (
    <button
      style={{
        padding: '12px 24px',
        'font-size': '16px',
        'border-radius': '8px',
        border: 'none',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        'background-color': props.variant === 'primary' ? '#1976d2' : '#e0e0e0',
        color: props.variant === 'primary' ? '#fff' : '#333',
        opacity: props.disabled ? 0.5 : 1,
      }}
      disabled={props.disabled}
    >
      {props.label}
    </button>
  );
};

export const meta: StoryModule['meta'] = {
  title: 'MyButton',
  description: '示例按钮组件',
  category: 'Base',
};

export const stories: StoryModule['stories'] = {
  Primary: {
    name: 'Primary',
    render: (props) => <MyButton {...(props as any)} />,
    args: { label: 'Hello', variant: 'primary', disabled: false },
    argTypes: [
      { name: 'label', control: { type: 'text' }, defaultValue: 'Hello' },
      { name: 'variant', control: { type: 'select', options: ['primary', 'secondary'] }, defaultValue: 'primary' },
      { name: 'disabled', control: { type: 'boolean' }, defaultValue: false },
    ],
  },
  Disabled: {
    name: 'Disabled',
    render: (props) => <MyButton {...(props as any)} />,
    args: { label: 'Disabled', variant: 'primary', disabled: true },
  },
};
