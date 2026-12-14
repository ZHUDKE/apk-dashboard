import { Background, Controls, MarkerType, Position, ReactFlow, type Edge, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useMemo } from 'react';
import type { CallGraphNodeKind } from '@/shared/types/domain';
import styles from './samples.module.css';

export interface CallGraphViewProps {
  nodes: { id: string; label: string; kind: CallGraphNodeKind; x: number; y: number }[];
  edges: { source: string; target: string }[];
}

const KIND_STYLE: Record<CallGraphNodeKind, { background: string; border: string; label: string }> = {
  app: { background: '#e5effb', border: '#3b6ea5', label: 'App method' },
  framework: { background: '#eef1f4', border: '#8a96a3', label: 'Android framework' },
  sensitive_api: { background: '#fdecea', border: '#c2412d', label: 'Sensitive API' },
};

export function CallGraphView({ nodes, edges }: CallGraphViewProps) {
  const flowNodes = useMemo<Node[]>(
    () =>
      nodes.map((n) => ({
        id: n.id,
        position: { x: n.x, y: n.y },
        data: { label: n.label },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        draggable: false,
        connectable: false,
        style: {
          background: KIND_STYLE[n.kind].background,
          border: `1px solid ${KIND_STYLE[n.kind].border}`,
          borderRadius: 6,
          fontSize: 11,
          width: 210,
          padding: '6px 8px',
          color: '#17202a',
          overflowWrap: 'anywhere',
        },
      })),
    [nodes],
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      edges.map((e) => ({
        id: `${e.source}->${e.target}`,
        source: e.source,
        target: e.target,
        markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
        style: { stroke: '#9aa5b1' },
      })),
    [edges],
  );

  return (
    <div className={styles.graphWrap}>
      <div className={styles.graph}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          fitView
          minZoom={0.2}
          maxZoom={2}
          nodesConnectable={false}
          nodesDraggable={false}
        >
          <Background gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <ul className={styles.legend} aria-label="Legend">
        {(Object.keys(KIND_STYLE) as CallGraphNodeKind[]).map((kind) => (
          <li key={kind}>
            <span
              className={styles.swatch}
              style={{ background: KIND_STYLE[kind].background, borderColor: KIND_STYLE[kind].border }}
            />
            {KIND_STYLE[kind].label} ({nodes.filter((n) => n.kind === kind).length})
          </li>
        ))}
        <li className={styles.legendHint}>Scroll to zoom, drag to pan.</li>
      </ul>
    </div>
  );
}
