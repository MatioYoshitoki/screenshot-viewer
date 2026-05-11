declare module 'tsx' {
  // tsx 运行时 loader，无显式导出
}

declare module 'virtual:stories' {
  interface StoryEntry {
    module: import('./index.js').StoryModule | import('./index.js').FlutterStoryModule;
    projectId: string;
    type: 'solid' | 'flutter';
    path: string;
  }

  const modules: Record<string, StoryEntry>;
  export const projects: Array<{ id: string; path: string }>;
  export default modules;
}
