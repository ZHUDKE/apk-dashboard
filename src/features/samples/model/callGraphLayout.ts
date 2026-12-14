import type { CallGraph, CallGraphNodeKind } from '@/shared/types/domain';

export interface PositionedNode {
  id: string;
  label: string;
  kind: CallGraphNodeKind;
  x: number;
  y: number;
}

export const COLUMN_GAP_X = 260;
export const ROW_GAP_Y = 56;
/** Tall layers are wrapped into several columns so the graph keeps a readable aspect ratio. */
export const MAX_ROWS_PER_COLUMN = 9;

/**
 * Simple layered layout, left to right. A node's layer is the length of the
 * longest call chain that reaches it from an entry point (a node without callers).
 * Recursive calls create cycles, so back edges found by a depth-first search are
 * ignored before the layers are computed.
 */
export function layoutCallGraph(graph: CallGraph): PositionedNode[] {
  const callees = new Map<string, string[]>();
  graph.nodes.forEach((n) => callees.set(n.id, []));
  graph.edges.forEach((e) => callees.get(e.source)?.push(e.target));

  // 1. Depth-first search marks edges that point back to a node on the current path.
  const backEdges = new Set<string>();
  const state = new Map<string, 'active' | 'done'>();
  const visit = (id: string) => {
    state.set(id, 'active');
    for (const target of callees.get(id) ?? []) {
      const targetState = state.get(target);
      if (targetState === 'active') backEdges.add(`${id}->${target}`);
      else if (targetState === undefined) visit(target);
    }
    state.set(id, 'done');
  };
  const hasCaller = new Set(graph.edges.map((e) => e.target));
  graph.nodes.filter((n) => !hasCaller.has(n.id)).forEach((n) => visit(n.id));
  graph.nodes.filter((n) => !state.has(n.id)).forEach((n) => visit(n.id)); // nodes reachable only through a cycle

  // 2. Longest path from an entry point on the remaining acyclic graph.
  const callers = new Map<string, string[]>();
  graph.nodes.forEach((n) => callers.set(n.id, []));
  graph.edges
    .filter((e) => !backEdges.has(`${e.source}->${e.target}`))
    .forEach((e) => callers.get(e.target)?.push(e.source));

  const layer = new Map<string, number>();
  const depth = (id: string): number => {
    const known = layer.get(id);
    if (known !== undefined) return known;
    const parents = callers.get(id) ?? [];
    const value = parents.length === 0 ? 0 : Math.max(...parents.map(depth)) + 1;
    layer.set(id, value);
    return value;
  };
  graph.nodes.forEach((n) => depth(n.id));

  // Group nodes by layer; inside a layer sensitive APIs are kept together at the end.
  const kindOrder: Record<CallGraphNodeKind, number> = { app: 0, framework: 1, sensitive_api: 2 };
  const layers = new Map<number, CallGraph['nodes']>();
  [...graph.nodes]
    .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind])
    .forEach((n) => {
      const l = layer.get(n.id) ?? 0;
      layers.set(l, [...(layers.get(l) ?? []), n]);
    });

  const layerIds = [...layers.keys()].sort((a, b) => a - b);
  const tallestColumn = Math.min(MAX_ROWS_PER_COLUMN, Math.max(...[...layers.values()].map((l) => l.length)));
  const positioned: PositionedNode[] = [];
  let column = 0;

  for (const l of layerIds) {
    const members = layers.get(l) ?? [];
    const columns = Math.ceil(members.length / MAX_ROWS_PER_COLUMN);
    members.forEach((n, index) => {
      const col = Math.floor(index / MAX_ROWS_PER_COLUMN);
      const row = index % MAX_ROWS_PER_COLUMN;
      const rowsInThisColumn = Math.min(MAX_ROWS_PER_COLUMN, members.length - col * MAX_ROWS_PER_COLUMN);
      // Center short columns vertically against the tallest one.
      const offset = ((tallestColumn - rowsInThisColumn) * ROW_GAP_Y) / 2;
      positioned.push({
        id: n.id,
        label: n.label,
        kind: n.kind,
        x: (column + col) * COLUMN_GAP_X,
        y: offset + row * ROW_GAP_Y,
      });
    });
    column += columns;
  }

  return positioned;
}
