import type { ImpactAnalysis } from '@orbital/impact';

export type ImpactHighlight = {
  nodeIds: Set<string>;
  edgeIds: Set<string>;
};

export function impactHighlight(result: ImpactAnalysis | null): ImpactHighlight {
  if (!result) return { nodeIds: new Set(), edgeIds: new Set() };
  return {
    nodeIds: new Set([result.root.id, ...result.affectedNodes.map((node) => node.id)]),
    edgeIds: new Set(result.paths.flatMap((path) => path.edgeIds)),
  };
}

export function isHighlighted(highlight: ImpactHighlight, kind: 'node' | 'edge', id: string): boolean {
  return kind === 'node' ? highlight.nodeIds.has(id) : highlight.edgeIds.has(id);
}
