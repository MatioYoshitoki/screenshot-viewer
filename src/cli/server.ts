import { createServer, type ViteDevServer } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const toolkitRoot = resolve(__dirname, '..', '..');
const entryPath = resolve(toolkitRoot, 'src/browser/entry.tsx');

export interface CreateUiToolkitServerOptions {
  cwd: string;
  port?: number;
}

export async function createUiToolkitServer(
  options: CreateUiToolkitServerOptions
): Promise<ViteDevServer> {
  const server = await createServer({
    root: options.cwd,
    appType: 'custom',
    server: {
      port: options.port ?? 0,
      host: '127.0.0.1',
      fs: {
        allow: [options.cwd, toolkitRoot],
      },
    },
    plugins: [solidPlugin()],
    esbuild: {
      jsx: 'preserve',
    },
    build: {
      target: 'esnext',
    },
  });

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

  return server;
}
