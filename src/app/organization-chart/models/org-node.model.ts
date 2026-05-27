/**
 * Tipos e interfaces do organograma de análise societária.
 *
 * Para adicionar um novo tipo de empresa:
 *   1. Inclua o literal em `CompanyType`.
 *   2. Adicione o rótulo em `COMPANY_TYPE_LABEL`.
 *   3. (Opcional) defina a cor `--accent-<tipo>` no SCSS do nó.
 */

/** Distingue pessoa jurídica de pessoa física. */
export type EntityType = 'company' | 'person';

/** Subtipo de pessoa jurídica (dirige o estilo corporativo). */
export type CompanyType = 'holding' | 'matriz' | 'filial' | 'subsidiaria' | 'spe';

export const ENTITY_TYPE_LABEL: Record<EntityType, string> = {
  company: 'Pessoa Jurídica',
  person: 'Pessoa Física',
};

export const COMPANY_TYPE_LABEL: Record<CompanyType, string> = {
  holding: 'Holding',
  matriz: 'Matriz',
  filial: 'Filial',
  subsidiaria: 'Subsidiária',
  spe: 'SPE',
};

/**
 * Formato de ENTRADA: o JSON hierárquico recebido pelo componente.
 * Campos complementares são opcionais — o painel exibe apenas o que existir.
 */
export interface OrgNodeData {
  id: string;
  name: string;
  /** CPF (pessoa) ou CNPJ (empresa), formatado ou apenas dígitos. */
  document?: string;
  entityType: EntityType;
  /** Apenas para `entityType === 'company'`. */
  companyType?: CompanyType;
  /** Cargo/função — apenas para pessoas. */
  role?: string;
  /** Participação societária em % (0–100). */
  ownership?: number;
  /** Empresa vinculada (texto livre, ex.: razão social da controladora). */
  linkedCompany?: string;
  email?: string;
  phone?: string;
  address?: string;
  children?: OrgNodeData[];
}

/**
 * Nó INTERNO já posicionado pelo layout.
 * Mantém referência ao `data` original para alimentar o painel sem cópias.
 * `x`/`y` são o canto superior-esquerdo do card (em unidades do canvas).
 */
export interface OrgChartNode {
  id: string;
  data: OrgNodeData;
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
  /** Quantidade de filhos diretos (vínculos). */
  childrenCount: number;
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

/** Item de breadcrumb (caminho da raiz até o nó selecionado). */
export interface BreadcrumbItem {
  id: string;
  name: string;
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
  nodeWidth: 248,
  nodeHeight: 104,
  siblingGap: 36,
  levelGap: 96,
  minZoom: 0.1,
  maxZoom: 3,
  cullMargin: 240,
};
