import { createUiToolkitServer } from '../../cli/server.js';
import { screenshotUrl, isServerRunning } from '../utils/screenshot.js';

export async function getComponentScreenshot(args: {
  component: string;
  story: string;
  cwd?: string;
  props?: Record<string, unknown>;
  port?: number;
}): Promise<{ base64: string; mimeType: string; url: string }> {
  const cwd = args.cwd || process.cwd();
  const storyParam = `${args.component}::${args.story}`;
  const propsParam = args.props ? JSON.stringify(args.props) : '';

  // 复用已有端口或启动临时 dev server
  const port = args.port || 5180;
  let server;
  let shouldClose = false;

  const running = await isServerRunning(port);
  if (!running) {
    // 没有运行的 server，启动一个临时的
    server = await createUiToolkitServer({ projects: [cwd], port });
    await server.listen();
    shouldClose = true;

    // 预热：触发 Vite 依赖预构建，避免截图时等待
    const warmupUrl = `http://127.0.0.1:${port}/`;
    try {
      await fetch(warmupUrl, { signal: AbortSignal.timeout(10000) });
    } catch {
      // 预热失败不影响后续截图，screenshotUrl 会处理等待
    }
  }

  const url = new URL(`http://127.0.0.1:${port}/`);
  url.searchParams.set('story', storyParam);
  if (propsParam) url.searchParams.set('props', propsParam);

  try {
    const screenshot = await screenshotUrl(url.toString(), {
      width: 1280,
      height: 720,
      selector: '#story-preview',
    });

    const base64 = screenshot.toString('base64');
    return { base64, mimeType: 'image/png', url: url.toString() };
  } finally {
    if (shouldClose && server) {
      await server.close();
    }
    // 注意：不再关闭浏览器，全局复用以提升性能
  }
}
