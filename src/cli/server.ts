import { createServer, type ViteDevServer, type Plugin } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { resolve, dirname, join, basename } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, readFileSync, statSync, readdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** 递归扫描匹配特定后缀的文件 */
function globRecursive(dir: string, suffix: string): string[] {
  const results: string[] = [];
  if (!existsSync(dir)) return results;
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...globRecursive(fullPath, suffix));
    } else if (entry.isFile() && entry.name.endsWith(suffix)) {
      results.push(fullPath);
    }
  }
  return results;
}
const toolkitRoot = resolve(__dirname, '..', '..');
const entryPath = resolve(toolkitRoot, 'src/browser/entry.tsx');

export interface CreateUiToolkitServerOptions {
  projects: string[];
  port?: number;
}

function projectName(absPath: string): string {
  return basename(absPath);
}

/** 扫描单个项目的故事文件 */
function scanProjectStories(projectDir: string): {
  projectId: string;
  projectPath: string;
  solidStories: Record<string, string>;
  flutterStories: Record<string, string>;
} {
  const solidStories: Record<string, string> = {};
  const flutterStories: Record<string, string> = {};

  const solidDir = join(projectDir, 'src', 'ui', 'stories');
  if (existsSync(solidDir)) {
    const solidFiles = globRecursive(solidDir, '.stories.tsx');
    for (const file of solidFiles) {
      const relPath = file.slice(solidDir.length + 1); // +1 for the trailing /
      solidStories[relPath] = file;
    }

    const flutterFiles = globRecursive(solidDir, '.flutter.json');
    for (const file of flutterFiles) {
      const relPath = file.slice(solidDir.length + 1);
      flutterStories[relPath] = file;
    }
  }

  const result = {
    projectId: projectName(projectDir),
    projectPath: projectDir,
    solidStories,
    flutterStories,
  };
  if (Object.keys(solidStories).length > 0 || Object.keys(flutterStories).length > 0) {
    console.log(`[virtual-stories] ${result.projectId}: solid=${Object.keys(solidStories).length} flutter=${Object.keys(flutterStories).length}`);
    for (const f of Object.keys(flutterStories)) console.log(`  flutter: ${f}`);
    for (const s of Object.keys(solidStories)) console.log(`  solid: ${s}`);
  }
  return result;
}

/** 生成虚拟模块内容 */
function generateVirtualStoriesModule(projects: ReturnType<typeof scanProjectStories>[]): string {
  const lines: string[] = [];

  let importIdx = 0;
  const registry: Record<string, { projectId: string; importIdx: number; path: string; type: 'solid' | 'flutter' }> = {};

  for (const proj of projects) {
    for (const [relPath, absPath] of Object.entries(proj.solidStories)) {
      const key = `${proj.projectId}/${relPath}`;
      const idx = importIdx++;
      lines.push(`import * as mod${idx} from '${absPath}';`);
      registry[key] = { projectId: proj.projectId, importIdx: idx, path: relPath, type: 'solid' };
    }
    for (const [relPath, absPath] of Object.entries(proj.flutterStories)) {
      const key = `${proj.projectId}/${relPath}`;
      const idx = importIdx++;
      lines.push(`import mod${idx} from '${absPath}';`);
      registry[key] = { projectId: proj.projectId, importIdx: idx, path: relPath, type: 'flutter' };
    }
  }

  // 构建运行时聚合对象
  lines.push('');
  lines.push('const modules = {};');
  for (const [key, entry] of Object.entries(registry)) {
    lines.push(`modules[${JSON.stringify(key)}] = { module: mod${entry.importIdx}, projectId: ${JSON.stringify(entry.projectId)}, type: ${JSON.stringify(entry.type)}, path: ${JSON.stringify(entry.path)} };`);
  }

  // 项目清单
  const projectList = projects.map((p) => ({ id: p.projectId, path: p.projectPath }));
  lines.push('');
  lines.push(`export const projects = ${JSON.stringify(projectList)};`);
  lines.push('export const storyModules = modules;');
  lines.push('export default storyModules;');

  return lines.join('\n');
}

function virtualStoriesPlugin(projects: ReturnType<typeof scanProjectStories>[]): Plugin {
  const virtualModuleId = 'virtual:stories';
  const resolvedVirtualModuleId = '\0' + virtualModuleId;

  // 提前生成模块代码，确保 glob 在服务启动时执行
  const moduleCode = generateVirtualStoriesModule(projects);

  return {
    name: 'virtual-stories',
    enforce: 'pre',
    resolveId(id: string) {
      if (id === virtualModuleId) return resolvedVirtualModuleId;
      return null;
    },
    load(id: string) {
      if (id === resolvedVirtualModuleId) return moduleCode;
      return null;
    },
  };
}

export async function createUiToolkitServer(
  options: CreateUiToolkitServerOptions
): Promise<ViteDevServer> {
  const { projects } = options;
  const rootProject = projects[0]!;

  // 扫描所有项目
  const scannedProjects = projects.map(scanProjectStories);

  // 所有允许的 fs 路径
  const fsAllow = [toolkitRoot, ...projects];

  const server = await createServer({
    root: rootProject,
    appType: 'custom',
    server: {
      port: options.port ?? 0,
      host: '127.0.0.1',
      fs: {
        allow: fsAllow,
      },
    },
    plugins: [virtualStoriesPlugin(scannedProjects), solidPlugin()],
    esbuild: {
      jsx: 'preserve',
    },
    build: {
      target: 'esnext',
    },
  });

  // 主页面 HTML
  server.middlewares.use((req, res, next) => {
    if (req.url === '/' || req.url?.startsWith('/?') || req.url === '/index.html') {
      res.setHeader('Content-Type', 'text/html');
      res.end(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UI Toolkit - Component Browser</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/@fs${entryPath}"></script>
</body>
</html>`);
      return;
    }
    next();
  });

  // Flutter Web 静态资源代理 — 多项目：/flutter_preview/<projectId>/
  for (const proj of scannedProjects) {
    const flutterWebDir = join(proj.projectPath, 'flutter_preview', 'build', 'web');
    if (!existsSync(flutterWebDir)) continue;

    const prefix = `/flutter_preview/${proj.projectId}/`;
    server.middlewares.use((req, res, next) => {
      const url = req.url ?? '/';
      if (!url.startsWith(prefix)) {
        next();
        return;
      }

      const relativePath = url.slice(prefix.length) || 'index.html';
      const filePath = join(flutterWebDir, relativePath);

      // 安全检查
      if (!filePath.startsWith(flutterWebDir)) {
        next();
        return;
      }

      // SPA fallback
      if (!existsSync(filePath)) {
        const indexPath = join(flutterWebDir, 'index.html');
        if (existsSync(indexPath)) {
          res.setHeader('Content-Type', 'text/html');
          res.end(readFileSync(indexPath, 'utf-8'));
          return;
        }
        next();
        return;
      }

      if (statSync(filePath).isDirectory()) {
        next();
        return;
      }

      const ext = filePath.split('.').pop() ?? '';
      const mimeTypes: Record<string, string> = {
        html: 'text/html',
        js: 'application/javascript',
        css: 'text/css',
        json: 'application/json',
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        svg: 'image/svg+xml',
        woff: 'font/woff',
        woff2: 'font/woff2',
        wasm: 'application/wasm',
        ttf: 'font/ttf',
      };
      res.setHeader('Content-Type', mimeTypes[ext] ?? 'application/octet-stream');
      res.end(readFileSync(filePath));
    });
  }

  return server;
}
