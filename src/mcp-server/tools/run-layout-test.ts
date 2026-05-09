import { runLayoutTests } from '../../visual-test/layout-test.js';
import type { LayoutTestResult } from '../../types/index.js';

export async function runLayoutTest(args: {
  scenario?: string;
  cwd?: string;
}): Promise<LayoutTestResult[]> {
  const cwd = args.cwd || process.cwd();
  const results = await runLayoutTests({ cwd });

  if (args.scenario) {
    return results.filter((r) => r.scenario.startsWith(args.scenario!));
  }

  return results;
}
