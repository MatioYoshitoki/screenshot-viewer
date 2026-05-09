import type { Plugin } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function uiToolkitPlugin(): Plugin {
  const toolkitSrc = resolve(__dirname, '..', '..', 'src');

  return {
    name: 'ui-toolkit',
    enforce: 'pre',
    resolveId(id) {
      if (id.startsWith('/@ui-toolkit/')) {
        const relativePath = id.slice('/@ui-toolkit/'.length);
        return resolve(toolkitSrc, relativePath);
      }
      return null;
    },
  };
}
