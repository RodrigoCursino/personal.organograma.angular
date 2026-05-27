import {
  type OrgChartConfig,
  type OrgChartNode,
  type OrgTransform,
} from '../models/org-node.model';

/** Retângulo no espaço do CANVAS (coordenadas pré-transform). */
export interface CanvasRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Converte a viewport visível (em px de tela) para coordenadas do canvas,
 * aplicando a transformação inversa do zoom/pan e uma margem de folga.
 */
export function visibleCanvasRect(
  viewportWidth: number,
  viewportHeight: number,
  transform: OrgTransform,
  margin: number,
): CanvasRect {
  const { x, y, k } = transform;
  return {
    minX: (-x - margin) / k,
    minY: (-y - margin) / k,
    maxX: (viewportWidth - x + margin) / k,
    maxY: (viewportHeight - y + margin) / k,
  };
}

/**
 * Culling: filtra apenas os nós que intersectam a viewport visível.
 * Permite renderizar (lazy) milhares de nós sem custo de DOM para os ocultos.
 */
export function cullNodes(
  nodes: readonly OrgChartNode[],
  rect: CanvasRect,
  config: OrgChartConfig,
): OrgChartNode[] {
  const { nodeWidth, nodeHeight } = config;
  const out: OrgChartNode[] = [];
  for (const n of nodes) {
    if (
      n.x + nodeWidth >= rect.minX &&
      n.x <= rect.maxX &&
      n.y + nodeHeight >= rect.minY &&
      n.y <= rect.maxY
    ) {
      out.push(n);
    }
  }
  return out;
}

/** Calcula a transformação que enquadra (fit) os bounds na viewport. */
export function fitTransform(
  bounds: { minX: number; minY: number; width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  config: OrgChartConfig,
  padding = 48,
): OrgTransform {
  if (bounds.width === 0 || bounds.height === 0) {
    return { x: viewportWidth / 2, y: padding, k: 1 };
  }
  const kx = (viewportWidth - padding * 2) / bounds.width;
  const ky = (viewportHeight - padding * 2) / bounds.height;
  const k = Math.max(
    config.minZoom,
    Math.min(config.maxZoom, Math.min(kx, ky, 1)),
  );
  const cx = bounds.minX + bounds.width / 2;
  const cy = bounds.minY + bounds.height / 2;
  return {
    x: viewportWidth / 2 - cx * k,
    y: viewportHeight / 2 - cy * k,
    k,
  };
}
