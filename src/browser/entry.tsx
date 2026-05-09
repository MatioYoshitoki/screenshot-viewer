import '/src/ui/dom/core/theme.css';
import { render } from 'solid-js/web';
import { createSignal, Show, createMemo, createResource, For } from 'solid-js';
import StoryRouter from './StoryRouter.js';
import PropsPanel from './PropsPanel.js';
import type { StoryModule, ScenePreview } from '../types/index.js';

const rawModules = import.meta.glob('/src/ui/stories/**/*.stories.tsx', { eager: true });
const storyModules: Record<string, StoryModule> = {};

for (const [path, mod] of Object.entries(rawModules)) {
  const m = mod as Record<string, unknown>;
  if (m.meta && m.stories) {
    storyModules[path] = m as unknown as StoryModule;
  }
}

// 从 URL query 参数中读取初始选中状态
const urlParams = new URLSearchParams(window.location.search);
const qStory = urlParams.get('story');
const qProps = urlParams.get('props');
const qScene = urlParams.get('scene');

function parseInitialSelection(): { path: string | null; key: string } {
  if (!qStory) return { path: null, key: 'Default' };

  const parts = qStory.includes('::') ? qStory.split('::') : [qStory, 'Default'];
  const fileHint = parts[0]!;
  const storyKeyHint = parts[1] || 'Default';

  for (const [path, mod] of Object.entries(storyModules)) {
    const fileName = path.replace('/src/ui/stories/', '').replace('.stories.tsx', '');
    const name = fileName.replace(/\//g, '.');
    if (name === fileHint || mod.meta.title === fileHint) {
      return { path, key: storyKeyHint };
    }
  }

  return { path: null, key: 'Default' };
}

function parseInitialProps(): Record<string, unknown> {
  if (!qProps) return {};
  try {
    return JSON.parse(qProps);
  } catch {
    return {};
  }
}

// 动态加载场景配置
async function loadScenarios(): Promise<ScenePreview[]> {
  try {
    const res = await fetch('/visual-test/scenarios.json');
    if (!res.ok) return [];
    const config = await res.json();
    return (config.scenarios || []).map((s: { label: string; url: string; viewports?: ScenePreview['viewports'] }) => ({
      label: s.label,
      url: s.url,
      viewports: s.viewports,
    }));
  } catch {
    return [];
  }
}

function BrowserApp() {
  const initial = parseInitialSelection();
  const [selectedPath, setSelectedPath] = createSignal<string | null>(initial.path);
  const [storyKey, setStoryKey] = createSignal<string>(initial.key);
  const [props, setProps] = createSignal<Record<string, unknown>>(parseInitialProps());
  const [selectedScene, setSelectedScene] = createSignal<string | null>(qScene);
  const [sceneViewport, setSceneViewport] = createSignal<{ width: number; height: number } | null>(null);

  const [scenes] = createResource(loadScenarios);

  const currentModule = createMemo(() => {
    const path = selectedPath();
    return path ? storyModules[path] : null;
  });

  const currentStory = createMemo(() => {
    const mod = currentModule();
    return mod?.stories[storyKey()] || null;
  });

  const storyElement = createMemo(() => {
    const story = currentStory();
    if (!story) return null;
    return story.render(props());
  });

  const currentScene = createMemo(() => {
    const label = selectedScene();
    if (!label) return null;
    return scenes()?.find((s) => s.label === label) || null;
  });

  const handleSelectStory = (path: string, key: string) => {
    setSelectedPath(path);
    setStoryKey(key);
    setSelectedScene(null);
    const mod = storyModules[path];
    const story = mod?.stories[key];
    if (story?.args) {
      setProps(story.args);
    } else {
      setProps({});
    }
  };

  const handleSelectScene = (label: string) => {
    setSelectedScene(label);
    setSelectedPath(null);
    setStoryKey('Default');
    const scene = scenes()?.find((s) => s.label === label);
    if (scene?.viewports && scene.viewports.length > 0) {
      setSceneViewport({ width: scene.viewports[0]!.width, height: scene.viewports[0]!.height });
    } else {
      setSceneViewport({ width: 414, height: 896 });
    }
  };

  // 初始化
  if (initial.path && storyModules[initial.path] && !qScene) {
    const mod = storyModules[initial.path]!;
    const story = mod.stories[initial.key];
    if (story?.args) setProps(story.args);
  } else if (!qScene && Object.keys(storyModules).length > 0) {
    const firstPath = Object.keys(storyModules)[0]!;
    const firstMod = storyModules[firstPath]!;
    const firstKey = Object.keys(firstMod.stories)[0] || 'Default';
    setSelectedPath(firstPath);
    setStoryKey(firstKey);
    const story = firstMod.stories[firstKey];
    if (story?.args) setProps(story.args);
  }

  return (
    <div style={{ display: 'flex', height: '100vh', 'font-family': 'system-ui, sans-serif' }}>
      <aside
        style={{
          width: '280px',
          'background-color': '#fff',
          'border-right': '1px solid #e0e0e0',
          overflow: 'auto',
        }}
      >
        <StoryRouter
          modules={storyModules}
          scenes={scenes() || []}
          selectedPath={selectedPath()}
          selectedStory={storyKey()}
          selectedScene={selectedScene()}
          onSelectStory={handleSelectStory}
          onSelectScene={handleSelectScene}
        />
      </aside>
      <main style={{ flex: 1, display: 'flex', 'flex-direction': 'column', overflow: 'hidden' }}>
        <div id="story-preview" style={{ flex: 1, padding: '24px', overflow: 'auto', 'background-color': '#f5f5f5' }}>
          <Show
            when={currentStory() || currentScene()}
            fallback={
              <div style={{ color: '#999', 'text-align': 'center', 'margin-top': '40px' }}>
                请从左侧选择一个组件故事或场景
              </div>
            }
          >
            <Show when={currentScene()}>
              {(scene) => {
                const vp = sceneViewport();
                return (
                  <div style={{ display: 'flex', 'flex-direction': 'column', 'align-items': 'center', gap: '16px' }}>
                    <div style={{ display: 'flex', gap: '8px', 'align-items': 'center' }}>
                      <span style={{ 'font-size': '12px', color: '#666' }}>视口:</span>
                      <For each={scene().viewports || [{ label: 'default', width: 414, height: 896 }]}>
                        {(v) => (
                          <button
                            style={{
                              'font-size': '12px',
                              padding: '4px 10px',
                              border: '1px solid #ddd',
                              'border-radius': '4px',
                              cursor: 'pointer',
                              'background-color': vp?.width === v.width && vp?.height === v.height ? '#e3f2fd' : '#fff',
                            }}
                            onClick={() => setSceneViewport({ width: v.width, height: v.height })}
                          >
                            {v.label} ({v.width}×{v.height})
                          </button>
                        )}
                      </For>
                    </div>
                    <div
                      style={{
                        width: `${vp?.width || 414}px`,
                        height: `${vp?.height || 896}px`,
                        border: '1px solid #ccc',
                        'border-radius': '8px',
                        overflow: 'hidden',
                        'background-color': '#000',
                      }}
                    >
                      <iframe
                        src={scene().url}
                        style={{ width: '100%', height: '100%', border: 'none' }}
                        title={scene().label}
                      />
                    </div>
                  </div>
                );
              }}
            </Show>
            <Show when={currentStory() && !currentScene()}>
              <div
                style={{
                  'background-color': '#fff',
                  padding: '24px',
                  'border-radius': '8px',
                  'box-shadow': '0 1px 3px rgba(0,0,0,0.1)',
                }}
              >
                {storyElement()}
              </div>
            </Show>
          </Show>
        </div>
        <Show when={currentStory()?.argTypes && !currentScene()}>
          <div
            style={{
              height: '220px',
              'background-color': '#fff',
              'border-top': '1px solid #e0e0e0',
              overflow: 'auto',
            }}
          >
            <PropsPanel
              argTypes={currentStory()!.argTypes!}
              values={props()}
              onChange={(name: string, value: unknown) => setProps((prev) => ({ ...prev, [name]: value }))}
            />
          </div>
        </Show>
      </main>
    </div>
  );
}

render(() => <BrowserApp />, document.getElementById('root')!);
