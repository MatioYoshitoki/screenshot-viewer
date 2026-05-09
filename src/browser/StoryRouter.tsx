import { For, Show, createSignal } from 'solid-js';
import type { StoryModule, ScenePreview } from '../types/index.js';

interface Props {
  modules: Record<string, StoryModule>;
  scenes: ScenePreview[];
  selectedPath: string | null;
  selectedStory: string;
  selectedScene: string | null;
  onSelectStory: (path: string, storyKey: string) => void;
  onSelectScene: (label: string) => void;
}

export default function StoryRouter(props: Props) {
  const [expandedCats, setExpandedCats] = createSignal<Set<string>>(new Set(['Base']));

  const categories = () => {
    const map = new Map<string, Array<{ path: string; module: StoryModule }>>();
    for (const [path, mod] of Object.entries(props.modules)) {
      const cat = mod.meta.category || 'Uncategorized';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push({ path, module: mod });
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
      <h2 style={{ 'font-size': '14px', 'font-weight': 'bold', margin: '0 0 16px', color: '#333' }}>
        🧩 Components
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
                  {({ path, module }) => (
                    <div style={{ 'margin-bottom': '6px' }}>
                      <div
                        style={{
                          'font-size': '13px',
                          color: '#333',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          'border-radius': '4px',
                          'background-color': props.selectedPath === path && !props.selectedScene ? '#e3f2fd' : 'transparent',
                        }}
                        onClick={() => props.onSelectStory(path, Object.keys(module.stories)[0] || 'Default')}
                      >
                        {module.meta.title}
                      </div>
                      <Show when={props.selectedPath === path && !props.selectedScene}>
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
                                onClick={() => props.onSelectStory(path, key)}
                              >
                                {s.name}
                              </div>
                            );}}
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
          🎮 Scenes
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
