import { describe, expect, it } from 'vitest';
import type { CallGraph } from '@/shared/types/domain';
import { COLUMN_GAP_X, layoutCallGraph } from './callGraphLayout';

describe('layoutCallGraph', () => {
  it('puts callees to the right of their callers and survives cycles', () => {
    const graph: CallGraph = {
      sha256: 'e'.repeat(64),
      nodes: [
        { id: 'main', label: 'MainActivity.onCreate', kind: 'app' },
        { id: 'load', label: 'PayloadLoader.load', kind: 'app' },
        { id: 'dex', label: 'DexClassLoader.loadClass', kind: 'sensitive_api' },
        { id: 'log', label: 'Log.d', kind: 'framework' },
      ],
      edges: [
        { source: 'main', target: 'load' },
        { source: 'load', target: 'dex' },
        { source: 'main', target: 'log' },
        { source: 'dex', target: 'load' }, // cycle
      ],
    };

    const byId = Object.fromEntries(layoutCallGraph(graph).map((n) => [n.id, n]));
    expect(Object.keys(byId)).toHaveLength(4);
    expect(byId.main!.x).toBe(0);
    expect(byId.load!.x).toBeGreaterThan(byId.main!.x);
    expect(byId.dex!.x).toBeGreaterThanOrEqual(byId.load!.x + COLUMN_GAP_X);
  });
});
