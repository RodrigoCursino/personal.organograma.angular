import { hierarchy, tree, type HierarchyNode } from 'd3-hierarchy';
import {
  type OrgBounds,
  type OrgChartConfig,
  type OrgChartNode,
  type OrgLink,
  type OrgNodeData,
} from '../models/org-node.model';

/** Resultado puro do cálculo de layout (sem dependência de DOM → SSR-safe). */
export interface LayoutResult {
  nodes: OrgChartNode[];
  links: OrgLink[];
  bounds: OrgBounds;
}

/**
 * Calcula o layout em árvore (top-down) a partir do JSON.
 *
 * Suporta múltiplas raízes envolvendo a entrada num nó sintético, que é
 * descartado do resultado. Filhos de nós colapsados são omitidos do layout.
 */
export function computeLayout(
  data: OrgNodeData[],
  collapsedIds: ReadonlySet<string>,
  config: OrgChartConfig,
): LayoutResult {
  const { nodeWidth, nodeHeight, siblingGap, levelGap } = config;

  // Raiz sintética (id reservado) para acomodar múltiplas raízes reais.
  const SYNTHETIC_ROOT_ID = '__org_root__';
  const root: OrgNodeData = {
    id: SYNTHETIC_ROOT_ID,
    name: '',
    entityType: 'company',
    children: data,
  };

  const h: HierarchyNode<OrgNodeData> = hierarchy<OrgNodeData>(root, (d) =>
    // Oculta filhos de nós colapsados (mas nunca da raiz sintética).
    d.id !== SYNTHETIC_ROOT_ID && collapsedIds.has(d.id) ? undefined : d.children,
  );

  // nodeSize: [espaçamento horizontal entre nós, espaçamento vertical entre níveis].
  const layout = tree<OrgNodeData>().nodeSize([
    nodeWidth + siblingGap,
    nodeHeight + levelGap,
  ]);
  const positioned = layout(h);

  const nodes: OrgChartNode[] = [];
  const linkById = new Map<string, OrgChartNode>();

  positioned.each((d) => {
    if (d.data.id === SYNTHETIC_ROOT_ID) return;

    // d.x = centro horizontal; d.y = nível * espaçamento vertical.
    // Subtrai um nível para que as raízes reais comecem em y = 0.
    const topLeftX = d.x - nodeWidth / 2;
    const topLeftY = (d.depth - 1) * (nodeHeight + levelGap);

    const childrenCount = d.data.children?.length ?? 0;
    const hasChildren = childrenCount > 0;
    const node: OrgChartNode = {
      id: d.data.id,
      data: d.data,
      x: topLeftX,
      y: topLeftY,
      depth: d.depth - 1,
      parentId:
        d.parent && d.parent.data.id !== SYNTHETIC_ROOT_ID ? d.parent.data.id : null,
      hasChildren,
      childrenCount,
      collapsed: hasChildren && collapsedIds.has(d.data.id),
    };
    nodes.push(node);
    linkById.set(node.id, node);
  });

  // Conexões: do rodapé do pai ao topo do filho (apenas entre nós visíveis).
  const links: OrgLink[] = [];
  for (const node of nodes) {
    if (!node.parentId) continue;
    const parent = linkById.get(node.parentId);
    if (!parent) continue;
    const sx = parent.x + nodeWidth / 2;
    const sy = parent.y + nodeHeight;
    const tx = node.x + nodeWidth / 2;
    const ty = node.y;
    links.push({
      id: `${parent.id}->${node.id}`,
      sourceId: parent.id,
      targetId: node.id,
      path: verticalLinkPath(sx, sy, tx, ty),
    });
  }

  return { nodes, links, bounds: computeBounds(nodes, nodeWidth, nodeHeight) };
}

/** Curva de Bézier vertical suave entre dois pontos (estilo d3.linkVertical). */
export function verticalLinkPath(sx: number, sy: number, tx: number, ty: number): string {
  const midY = (sy + ty) / 2;
  return `M${sx},${sy}C${sx},${midY} ${tx},${midY} ${tx},${ty}`;
}

/** Caixa delimitadora de todos os nós (inclui o tamanho do card). */
export function computeBounds(
  nodes: readonly OrgChartNode[],
  nodeWidth: number,
  nodeHeight: number,
): OrgBounds {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + nodeWidth);
    maxY = Math.max(maxY, n.y + nodeHeight);
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}
