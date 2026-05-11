import { For, Show, createSignal } from 'solid-js';
import type { StoryModule, FlutterStoryModule, ScenePreview } from '../types/index.js';

interface StoryEntry {
  module: StoryModule | FlutterStoryModule;
  projectId: string;
  type: 'solid' | 'flutter';
  path: string;
}

interface Props {
  projects: Array<{ id: string; path: string }>;
  entries: Record<string, StoryEntry>;
  selectedProjectId: string;
  selectedEntryKey: string | null;
  selectedStory: string;
  selectedScene: string | null;
  scenes: ScenePreview[];
  onSelectProject: (projectId: string) => void;
  onSelectStory: (projectId: string, entryKey: string, storyKey: string) => void;
  onSelectScene: (label: string) => void;
}

export default function StoryRouter(props: Props) {
  const [expandedCats, setExpandedCats] = createSignal<Set<string>>(new Set(['Base']));

  // 按选定项目过滤条目
  const projectEntries = () => {
    const prefix = `${props.selectedProjectId}/`;
    return Object.entries(props.entries).filter(([key]) => key.startsWith(prefix));
  };

  // 按 category 分组
  const categories = () => {
    const map = new Map<string, Array<{ entryKey: string; module: StoryModule | FlutterStoryModule; isFlutter: boolean }>>();
    for (const [entryKey, entry] of projectEntries()) {
      const cat = entry.module.meta.category || 'Uncategorized';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push({ entryKey, module: entry.module, isFlutter: entry.type === 'flutter' });
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  };

  const toggleCat = (cat: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  return (
    <div style={{ padding: '12px' }}>
      {/* 项目选择器 */}
      <h2 style={{ 'font-size': '12px', 'font-weight': 'bold', margin: '0 0 8px', color: '#888', 'text-transform': 'uppercase' }}>
        Projects
      </h2>
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '4px', 'margin-bottom': '16px' }}>
        <For each={props.projects}>
          {(proj) => (
            <button
              style={{
                'font-size': '12px',
                padding: '4px 12px',
                border: `1px solid ${props.selectedProjectId === proj.id ? '#1976d2' : '#ddd'}`,
                'border-radius': '16px',
                cursor: 'pointer',
                'background-color': props.selectedProjectId === proj.id ? '#e3f2fd' : '#fafafa',
                color: props.selectedProjectId === proj.id ? '#1976d2' : '#666',
                'font-weight': props.selectedProjectId === proj.id ? 'bold' : 'normal',
              }}
              onClick={() => props.onSelectProject(proj.id)}
            >
              {proj.id}
            </button>
          )}
        </For>
      </div>

      {/* 分割线 */}
      <div style={{ 'border-top': '1px solid #e0e0e0', margin: '8px 0 16px' }} />

      {/* 组件树 */}
      <h2 style={{ 'font-size': '14px', 'font-weight': 'bold', margin: '0 0 16px', color: '#333' }}>
        Components
      </h2>
      <For each={categories()}>
        {([cat, items]) => (
          <div style={{ 'margin-bottom': '8px' }}>
            <div
              style={{
                'font-size': '12px',
                'font-weight': 'bold',
                color: '#555',
                padding: '6px 8px',
                cursor: 'pointer',
                'border-radius': '4px',
              }}
              onClick={() => toggleCat(cat)}
            >
              {expandedCats().has(cat) ? '▼' : '▶'} {cat}
            </div>
            <Show when={expandedCats().has(cat)}>
              <div style={{ 'margin-left': '8px', 'margin-top': '4px' }}>
                <For each={items}>
                  {({ entryKey, module, isFlutter }) => (
                    <div style={{ 'margin-bottom': '6px' }}>
                      <div
                        style={{
                          'font-size': '13px',
                          color: '#333',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          'border-radius': '4px',
                          'background-color': props.selectedEntryKey === entryKey && !props.selectedScene ? '#e3f2fd' : 'transparent',
                        }}
                        onClick={() => props.onSelectStory(props.selectedProjectId, entryKey, Object.keys(module.stories)[0] || 'Default')}
                      >
                        {isFlutter ? '🪽 ' : ''}{module.meta.title}
                      </div>
                      <Show when={props.selectedEntryKey === entryKey && !props.selectedScene}>
                        <div style={{ 'margin-left': '12px', 'margin-top': '2px' }}>
                          <For each={Object.entries(module.stories)}>
                            {([key, story]) => {
                              const s = story as { name: string };
                              return (
                                <div
                                  style={{
                                    'font-size': '12px',
                                    color: props.selectedStory === key ? '#1976d2' : '#666',
                                    'font-weight': props.selectedStory === key ? 'bold' : 'normal',
                                    padding: '2px 8px',
                                    cursor: 'pointer',
                                    'border-radius': '3px',
                                    'background-color': props.selectedStory === key ? '#e3f2fd' : 'transparent',
                                  }}
                                  onClick={() => props.onSelectStory(props.selectedProjectId, entryKey, key)}
                                >
                                  {s.name}
                                </div>
                              );
                            }}
                          </For>
                        </div>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        )}
      </For>

      <Show when={props.scenes.length > 0}>
        <h2 style={{ 'font-size': '14px', 'font-weight': 'bold', margin: '20px 0 16px', color: '#333' }}>
          Scenes
        </h2>
        <For each={props.scenes}>
          {(scene) => (
            <div style={{ 'margin-bottom': '6px' }}>
              <div
                style={{
                  'font-size': '13px',
                  color: '#333',
                  padding: '4px 8px',
                  cursor: 'pointer',
                  'border-radius': '4px',
                  'background-color': props.selectedScene === scene.label ? '#e3f2fd' : 'transparent',
                }}
                onClick={() => props.onSelectScene(scene.label)}
              >
                {scene.label}
              </div>
            </div>
          )}
        </For>
      </Show>
    </div>
  );
}
