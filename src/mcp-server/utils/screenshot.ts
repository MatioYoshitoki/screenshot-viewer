/**
 * Playwright 截图封装
 *
 * 优化点：
 * 1. 浏览器实例全局复用，不在每次截图后关闭
 * 2. page.goto 使用 networkidle 等待策略
 * 3. 移除固定 8 秒盲等，改为依赖 waitForSelector 智能等待
 * 4. 探测已有 server 时增加 2 秒超时
 * 5. 截图失败时自动重试 1 次
 */

import { chromium, type Browser, type Page } from 'playwright';

let browser: Browser | null = null;
let browserLaunchPromise: Promise<Browser> | null = null;

export async function getBrowser(): Promise<Browser> {
  if (browser) {
    // 检查浏览器是否仍然可用
    try {
      await browser.contexts();
      return browser;
    } catch {
      browser = null;
      browserLaunchPromise = null;
    }
  }

  if (!browserLaunchPromise) {
    browserLaunchPromise = chromium.launch({ headless: true });
    browser = await browserLaunchPromise;
    browserLaunchPromise = null;
  }

  return browserLaunchPromise ?? browser!;
}

export async function getPage(): Promise<Page> {
  const b = await getBrowser();
  return b.newPage();
}

export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
    browserLaunchPromise = null;
  }
}

/**
 * 探测指定端口的 dev server 是否已运行
 */
export async function isServerRunning(port: number, timeoutMs = 2000): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return response.ok;
  } catch {
    clearTimeout(timer);
    return false;
  }
}

export interface ScreenshotOptions {
  width?: number;
  height?: number;
  selector?: string;
  fullPage?: boolean;
  /** 截图失败时自动重试次数（默认 1） */
  retries?: number;
}

/**
 * 对指定 URL 截图
 */
export async function screenshotUrl(url: string, options?: ScreenshotOptions): Promise<Buffer> {
  const retries = options?.retries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const page = await getPage();
    try {
      await page.setViewportSize({
        width: options?.width || 1280,
        height: options?.height || 720,
      });

      // 使用 networkidle 等待网络请求基本结束，Vite 模块加载完成
      await page.goto(url, { waitUntil: 'networkidle' });

      // 等待 Solid/Vite 渲染完成
      await page.waitForSelector('#story-preview', { timeout: 30000 });

      if (options?.selector) {
        const element = page.locator(options.selector).first();
        return await element.screenshot({ type: 'png' });
      }

      return await page.screenshot({ type: 'png', fullPage: options?.fullPage ?? false });
    } catch (err) {
      lastError = err;
      // 最后一次尝试不再等待
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    } finally {
      await page.close();
    }
  }

  throw lastError;
}

export interface FlutterScreenshotOptions {
  width?: number;
  height?: number;
  /** waitForSelector within the iframe (flt-canvas for CanvasKit, body for HTML renderer) */
  iframeSelector?: string;
  retries?: number;
}

/**
 * 截取浏览器页面内嵌的 Flutter iframe 内容
 *
 * 工作流：
 * 1. page.goto 到组件浏览器的 URL（带 ?story=... 参数选中 Flutter widget）
 * 2. 等待 iframe 加载 & Flutter canvas 渲染完毕
 * 3. 对 iframe 内部截图
 */
export async function screenshotFlutterPreview(
  url: string,
  options?: FlutterScreenshotOptions
): Promise<Buffer> {
  const retries = options?.retries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const page = await getPage();
    try {
      await page.setViewportSize({
        width: options?.width || 1280,
        height: options?.height || 720,
      });

      await page.goto(url, { waitUntil: 'networkidle' });

      // 等待组件浏览器本身的 story-preview 容器渲染
      await page.waitForSelector('#story-preview', { timeout: 30000 });

      // 等待 Flutter iframe 加载
      const iframeLocator = page.locator('iframe[title^="Flutter:"]');
      await iframeLocator.first().waitFor({ state: 'visible', timeout: 30000 });

      // 等待 Flutter 渲染完成（CanvasKit 模式使用 flt-canvas）
      const frame = await iframeLocator.first().contentFrame();
      if (!frame) {
        throw new Error('Unable to access Flutter iframe content');
      }

      try {
        await frame.locator('flt-canvas').first().waitFor({ state: 'visible', timeout: 15000 });
      } catch {
        // HTML renderer 模式没有 flt-canvas，等待 body 即可
        await frame.locator('body').first().waitFor({ state: 'visible', timeout: 5000 });
      }

      // 对 iframe 内部截图
      const element = options?.iframeSelector
        ? frame.locator(options.iframeSelector).first()
        : frame.locator('body').first();

      return await element.screenshot({ type: 'png' });
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    } finally {
      await page.close();
    }
  }

  throw lastError;
}
