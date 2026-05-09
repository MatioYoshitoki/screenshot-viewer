/**
 * DOM / Canvas 信息提取工具
 */

import { getPage } from './screenshot.js';

/**
 * 获取页面完整 DOM HTML
 */
export async function extractHtml(url: string): Promise<string> {
  const page = await getPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  return page.content();
}

/**
 * 获取 Canvas 像素数据
 */
export async function extractCanvasData(
  url: string,
  canvasSelector: string
): Promise<{ width: number; height: number; data: Buffer }> {
  const page = await getPage();
  await page.goto(url, { waitUntil: 'networkidle' });

  const result = await page.evaluate((selector) => {
    const canvas = document.querySelector(selector) as HTMLCanvasElement | null;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: Array.from(imageData.data),
    };
  }, canvasSelector);

  if (!result) {
    throw new Error(`Canvas not found: ${canvasSelector}`);
  }

  return {
    width: result.width,
    height: result.height,
    data: Buffer.from(result.data),
  };
}
