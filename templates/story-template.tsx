import type { StoryModule } from 'ui-toolkit';
import type { Component } from 'solid-js';

// TODO: 替换为你的实际组件
const MyComponent: Component<{ title: string; count: number }> = (props) => {
  return (
    <div>
      <h1>{props.title}</h1>
      <p>Count: {props.count}</p>
    </div>
  );
};

export const meta = {
  title: 'Example/MyComponent',
  description: '这是一个示例故事文件',
  category: 'Example',
};

export const stories: StoryModule['stories'] = {
  Default: {
    name: 'Default',
    render: (props) => <MyComponent {...(props as any)} />,
    args: {
      title: 'Hello World',
      count: 0,
    },
    argTypes: [
      { name: 'title', control: { type: 'text' }, defaultValue: 'Hello World' },
      { name: 'count', control: { type: 'number', min: 0, max: 100 }, defaultValue: 0 },
    ],
  },
};
