/**
 * Tipos e interfaces do organograma.
 *
 * Para adicionar um novo tipo de nó:
 *   1. Inclua o literal em `OrgNodeType`.
 *   2. Defina a cor `--node-<tipo>` no SCSS (tema claro e escuro).
 *   3. (Opcional) mapeie um rótulo em `NODE_TYPE_LABEL`.
 * Nenhuma mudança de lógica é necessária.
 */
export type OrgNodeType = 'holding' | 'empresa' | 'sociedade';

/** Rótulo legível por tipo, exibido no badge do card. */
export const NODE_TYPE_LABEL: Record<OrgNodeType, string> = {
  holding: 'Holding',
  empresa: 'Empresa',
  sociedade: 'Sociedade',
};

/** Formato de ENTRADA: o JSON hierárquico recebido pelo componente. */
export interface OrgNodeData {
  id: string;
  name: string;
  type: OrgNodeType;
  children?: OrgNodeData[];
}

/**
 * Nó INTERNO já posicionado pelo layout.
 * `x`/`y` são o canto superior-esquerdo do card (em unidades do canvas).
 */
export interface OrgChartNode {
  id: string;
  name: string;
  type: OrgNodeType;
  /** Coordenada X do canto superior-esquerdo do card. */
  x: number;
  /** Coordenada Y do canto superior-esquerdo do card. */
  y: number;
  /** Profundidade na árvore (0 = raiz real). */
  depth: number;
  /** Id do pai, ou null para raízes. */
  parentId: string | null;
  /** Possui filhos no JSON original (independente de estar colapsado). */
  hasChildren: boolean;
  /** Está colapsado (filhos ocultos). */
  collapsed: boolean;
}

/** Conexão entre dois nós, com o `d` do <path> já calculado. */
export interface OrgLink {
  id: string;
  sourceId: string;
  targetId: string;
  /** Atributo `d` do <path> SVG. */
  path: string;
}

/** Caixa delimitadora de todos os nós visíveis (para fit/minimapa). */
export interface OrgBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

/** Transformação atual do canvas (pan + zoom). */
export interface OrgTransform {
  x: number;
  y: number;
  k: number;
}

/** Opções de configuração do organograma. */
export interface OrgChartConfig {
  nodeWidth: number;
  nodeHeight: number;
  /** Espaço horizontal entre irmãos. */
  siblingGap: number;
  /** Espaço vertical entre níveis. */
  levelGap: number;
  minZoom: number;
  maxZoom: number;
  /** Margem (em px de tela) usada no culling de viewport. */
  cullMargin: number;
}

export const DEFAULT_ORG_CHART_CONFIG: OrgChartConfig = {
  nodeWidth: 200,
  nodeHeight: 72,
  siblingGap: 32,
  levelGap: 80,
  minZoom: 0.1,
  maxZoom: 3,
  cullMargin: 200,
};
