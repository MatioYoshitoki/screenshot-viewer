import '/src/ui/dom/core/theme.css';
import { render } from 'solid-js/web';
import { createSignal, Show, createMemo, createResource, For } from 'solid-js';
import StoryRouter from './StoryRouter.js';
import PropsPanel from './PropsPanel.js';
import { FlutterPreview } from './FlutterPreview.js';
import type { StoryModule, FlutterStoryModule, ScenePreview } from '../types/index.js';

// virtual:stories 聚合了所有项目的 Solid + Flutter 故事
import storyModules, { projects as projectList } from 'virtual:stories';

interface StoryEntry {
  module: StoryModule | FlutterStoryModule;
  projectId: string;
  type: 'solid' | 'flutter';
  path: string;
}

const storyEntries = storyModules as Record<string, StoryEntry>;

// 项目列表
const projects: Array<{ id: string; path: string }> = projectList;
const defaultProjectId = projects[0]?.id ?? '';

// URL 参数
const urlParams = new URLSearchParams(window.location.search);
const qProject = urlParams.get('project');
const qStory = urlParams.get('story');
const qProps = urlParams.get('props');
const qScene = urlParams.get('scene');

type SelectionInfo = { projectId: string; path: string | null; key: string };

function parseInitialSelection(): SelectionInfo {
  const projectId = qProject && projects.some((p) => p.id === qProject) ? qProject : defaultProjectId;

  if (!qStory) return { projectId, path: null, key: 'Default' };

  const parts = qStory.includes('::') ? qStory.split('::') : [qStory, 'Default'];
  const fileHint = parts[0]!;
  const storyKeyHint = parts[1] || 'Default';

  // 搜索所有项目的条目
  const projectPrefix = `${projectId}/`;
  for (const [entryKey, entry] of Object.entries(storyEntries)) {
    if (!entryKey.startsWith(projectPrefix)) continue;

    const relativeKey = entryKey.slice(projectPrefix.length);
    const fileName = relativeKey.replace(/\.stories\.tsx$/, '').replace(/\.flutter\.json$/, '');
    const name = fileName.replace(/\//g, '.');
    const title = entry.module.meta.title;

    if (name === fileHint || title === fileHint) {
      return { projectId, path: entryKey, key: storyKeyHint };
    }
  }

  // fallback: search all projects
  for (const [entryKey, entry] of Object.entries(storyEntries)) {
    const parts2 = entryKey.split('/');
    const relativeKey = parts2.slice(1).join('/');
    const fileName = relativeKey.replace(/\.stories\.tsx$/, '').replace(/\.flutter\.json$/, '');
    const name = fileName.replace(/\//g, '.');
    if (name === fileHint || entry.module.meta.title === fileHint) {
      return { projectId: entry.projectId, path: entryKey, key: storyKeyHint };
    }
  }

  return { projectId, path: null, key: 'Default' };
}

function getFlutterHostUrl(projectId: string): string {
  return `/flutter_preview/${projectId}/`;
}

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
  const [selectedProjectId, setSelectedProjectId] = createSignal<string>(initial.projectId);
  const [selectedEntryKey, setSelectedEntryKey] = createSignal<string | null>(initial.path);
  const [storyKey, setStoryKey] = createSignal<string>(initial.key);
  const [props, setProps] = createSignal<Record<string, unknown>>(parseInitialProps());
  const [selectedScene, setSelectedScene] = createSignal<string | null>(qScene);
  const [sceneViewport, setSceneViewport] = createSignal<{ width: number; height: number } | null>(null);
  const [scenes] = createResource(loadScenarios);

  const isFlutter = () => {
    const key = selectedEntryKey();
    if (!key) return false;
    return storyEntries[key]?.type === 'flutter';
  };

  const currentEntry = createMemo(() => {
    const key = selectedEntryKey();
    return key ? storyEntries[key] : null;
  });

  const currentModule = createMemo(() => currentEntry()?.module ?? null);

  const currentStory = createMemo(() => {
    const mod = currentModule();
    return mod?.stories[storyKey()] || null;
  });

  const currentWidgetName = createMemo(() => {
    if (!isFlutter()) return null;
    const story = currentStory() as import('../types/index.js').FlutterStory | null;
    return story?.widget ?? null;
  });

  const storyElement = createMemo(() => {
    if (isFlutter()) return null;
    const story = currentStory();
    if (!story || !('render' in story)) return null;
    return story.render(props());
  });

  const currentScene = createMemo(() => {
    const label = selectedScene();
    if (!label) return null;
    return scenes()?.find((s) => s.label === label) || null;
  });

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedEntryKey(null);
    setStoryKey('Default');
    setSelectedScene(null);
    setProps({});

    // 选中该项目的第一个 story
    const prefix = `${projectId}/`;
    for (const [key] of Object.entries(storyEntries)) {
      if (key.startsWith(prefix)) {
        setSelectedEntryKey(key);
        const entry = storyEntries[key]!;
        const firstKey = Object.keys(entry.module.stories)[0] || 'Default';
        setStoryKey(firstKey);
        const story = entry.module.stories[firstKey];
        if (story?.args) setProps(story.args);
        break;
      }
    }
  };

  const handleSelectStory = (projectId: string, entryKey: string, storyKeyName: string) => {
    setSelectedProjectId(projectId);
    setSelectedEntryKey(entryKey);
    setStoryKey(storyKeyName);
    setSelectedScene(null);

    const entry = storyEntries[entryKey];
    if (!entry) return;

    const story = entry.module.stories[storyKeyName];
    if (story?.args) {
      setProps(story.args);
    } else {
      setProps({});
    }
  };

  const handleSelectScene = (label: string) => {
    setSelectedScene(label);
    setSelectedEntryKey(null);
    setStoryKey('Default');
    const scene = scenes()?.find((s) => s.label === label);
    if (scene?.viewports && scene.viewports.length > 0) {
      setSceneViewport({ width: scene.viewports[0]!.width, height: scene.viewports[0]!.height });
    } else {
      setSceneViewport({ width: 414, height: 896 });
    }
  };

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
          projects={projects}
          entries={storyEntries}
          selectedProjectId={selectedProjectId()}
          selectedEntryKey={selectedEntryKey()}
          selectedStory={storyKey()}
          selectedScene={selectedScene()}
          scenes={scenes() || []}
          onSelectProject={handleSelectProject}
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
              <Show when={isFlutter() && currentWidgetName()}>
                <div style={{ height: '100%', 'min-height': '400px' }}>
                  <FlutterPreview
                    widgetName={currentWidgetName()!}
                    props={props()}
                    flutterHostUrl={getFlutterHostUrl(selectedProjectId())}
                  />
                </div>
              </Show>
              <Show when={!isFlutter()}>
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

function parseInitialProps(): Record<string, unknown> {
  if (!qProps) return {};
  try {
    return JSON.parse(qProps);
  } catch {
    return {};
  }
}

render(() => <BrowserApp />, document.getElementById('root')!);
