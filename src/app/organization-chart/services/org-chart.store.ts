import { computed, Injectable, signal } from '@angular/core';
import {
  type BreadcrumbItem,
  DEFAULT_ORG_CHART_CONFIG,
  type OrgChartConfig,
  type OrgChartNode,
  type OrgNodeData,
  type OrgTransform,
} from '../models/org-node.model';
import { stripDocument } from '../utils/document.util';
import { computeLayout } from '../utils/layout.util';
import { cullNodes, fitTransform, visibleCanvasRect } from '../utils/viewport.util';

/**
 * Estado reativo do organograma, baseado em signals.
 * Não acessa o DOM → seguro para SSR. Provido por instância de componente.
 */
@Injectable()
export class OrgChartStore {
  // --- Entradas / estado bruto ---
  readonly data = signal<OrgNodeData[]>([]);
  readonly config = signal<OrgChartConfig>(DEFAULT_ORG_CHART_CONFIG);
  readonly collapsedIds = signal<ReadonlySet<string>>(new Set());
  readonly selectedId = signal<string | null>(null);
  readonly drawerOpen = signal<boolean>(false);
  /** Histórico de seleção (mais recente por último), sem duplicatas adjacentes. */
  readonly selectionHistory = signal<readonly string[]>([]);
  readonly searchTerm = signal<string>('');
  readonly transform = signal<OrgTransform>({ x: 0, y: 0, k: 1 });
  readonly viewportSize = signal<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // --- Layout derivado (recalcula só quando data/collapsed/config mudam) ---
  private readonly layoutResult = computed(() =>
    computeLayout(this.data(), this.collapsedIds(), this.config()),
  );
  readonly nodes = computed(() => this.layoutResult().nodes);
  readonly links = computed(() => this.layoutResult().links);
  readonly bounds = computed(() => this.layoutResult().bounds);

  private readonly nodeById = computed(() => {
    const map = new Map<string, OrgChartNode>();
    for (const n of this.nodes()) map.set(n.id, n);
    return map;
  });

  /** Nó atualmente selecionado (ou null). */
  readonly selectedNode = computed<OrgChartNode | null>(() => {
    const id = this.selectedId();
    return id ? (this.nodeById().get(id) ?? null) : null;
  });

  /** Nós relacionados ao selecionado: controladora (pai) + vínculos (filhos). */
  readonly relatedNodes = computed<{ parent: OrgChartNode | null; children: OrgChartNode[] }>(
    () => {
      const node = this.selectedNode();
      if (!node) return { parent: null, children: [] };
      const map = this.nodeById();
      const parent = node.parentId ? (map.get(node.parentId) ?? null) : null;
      const children = this.nodes().filter((n) => n.parentId === node.id);
      return { parent, children };
    },
  );

  /** Caminho hierárquico (raiz → selecionado) para o breadcrumb. */
  readonly breadcrumb = computed<BreadcrumbItem[]>(() => {
    const trail: BreadcrumbItem[] = [];
    const map = this.nodeById();
    let id = this.selectedId();
    while (id) {
      const node = map.get(id);
      if (!node) break;
      trail.unshift({ id: node.id, name: node.data.name });
      id = node.parentId;
    }
    return trail;
  });

  /** Itens do histórico de seleção resolvidos em nós (mais recente primeiro). */
  readonly historyNodes = computed<OrgChartNode[]>(() => {
    const map = this.nodeById();
    return this.selectionHistory()
      .map((id) => map.get(id))
      .filter((n): n is OrgChartNode => !!n)
      .reverse();
  });

  /** Ids do nó selecionado até a raiz — usado para destacar o caminho. */
  readonly selectedPathIds = computed(() => {
    const path = new Set<string>();
    let id = this.selectedId();
    const map = this.nodeById();
    while (id) {
      const node = map.get(id);
      if (!node) break;
      path.add(node.id);
      id = node.parentId;
    }
    return path;
  });

  /**
   * Ids que casam com o termo de busca (case/acento-insensível).
   * O documento é indexado com e sem máscara, então CPF/CNPJ (inclusive o
   * alfanumérico) é encontrado digitando-se com ou sem pontuação.
   */
  readonly matchedIds = computed(() => {
    const raw = this.searchTerm();
    const term = normalize(raw);
    const ids = new Set<string>();
    if (!term) return ids;
    // Termo sem máscara para casar contra o documento normalizado.
    const termDoc = normalize(stripDocument(raw));
    for (const n of this.nodes()) {
      const doc = n.data.document ?? '';
      const haystack = normalize(`${n.data.name} ${doc} ${stripDocument(doc)}`);
      if (haystack.includes(term) || (!!termDoc && haystack.includes(termDoc))) {
        ids.add(n.id);
      }
    }
    return ids;
  });

  /** Esmaece o restante da árvore quando o painel está aberto. */
  readonly dimmedByDrawer = computed(
    () => this.drawerOpen() && this.selectedId() !== null,
  );

  /** Nós dentro da viewport (+ margem) — lazy rendering / culling. */
  readonly visibleNodes = computed(() => {
    const { width, height } = this.viewportSize();
    const cfg = this.config();
    // Sem tamanho de viewport (ex.: SSR), renderiza tudo.
    if (width === 0 || height === 0) return this.nodes();
    const rect = visibleCanvasRect(width, height, this.transform(), cfg.cullMargin);
    return cullNodes(this.nodes(), rect, cfg);
  });

  /** Conexões cujo origem ou destino está visível. */
  readonly visibleLinks = computed(() => {
    const visibleIds = new Set(this.visibleNodes().map((n) => n.id));
    if (visibleIds.size === this.nodes().length) return this.links();
    return this.links().filter(
      (l) => visibleIds.has(l.sourceId) || visibleIds.has(l.targetId),
    );
  });

  // --- Ações ---
  setData(data: OrgNodeData[]): void {
    this.data.set(data ?? []);
  }

  setConfig(partial: Partial<OrgChartConfig>): void {
    this.config.update((c) => ({ ...c, ...partial }));
  }

  /** Alterna o colapso de um nó com filhos. */
  toggle(id: string): void {
    this.collapsedIds.update((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  expandAll(): void {
    this.collapsedIds.set(new Set());
  }

  collapseAll(): void {
    const ids = new Set<string>();
    for (const n of this.nodes()) if (n.hasChildren) ids.add(n.id);
    this.collapsedIds.set(ids);
  }

  /** Seleciona um nó e abre o painel lateral; registra no histórico. */
  select(id: string | null): void {
    this.selectedId.set(id);
    if (id) {
      this.drawerOpen.set(true);
      this.selectionHistory.update((prev) =>
        prev[prev.length - 1] === id ? prev : [...prev, id],
      );
    } else {
      this.drawerOpen.set(false);
    }
  }

  /** Fecha o painel mantendo o nó destacado brevemente até a animação terminar. */
  closeDrawer(): void {
    this.drawerOpen.set(false);
    this.selectedId.set(null);
  }

  getNode(id: string): OrgChartNode | undefined {
    return this.nodeById().get(id);
  }

  search(term: string): void {
    this.searchTerm.set(term);
  }

  setTransform(t: OrgTransform): void {
    this.transform.set(t);
  }

  setViewportSize(width: number, height: number): void {
    this.viewportSize.set({ width, height });
  }

  /** Transformação que enquadra todo o organograma na viewport. */
  fitToViewport(): OrgTransform {
    const { width, height } = this.viewportSize();
    return fitTransform(this.bounds(), width, height, this.config());
  }

  /** Transformação que centraliza um nó específico (mantém o zoom atual). */
  transformToCenterNode(id: string): OrgTransform | null {
    const node = this.nodeById().get(id);
    if (!node) return null;
    const { width, height } = this.viewportSize();
    const { k } = this.transform();
    const cfg = this.config();
    const cx = node.x + cfg.nodeWidth / 2;
    const cy = node.y + cfg.nodeHeight / 2;
    return { x: width / 2 - cx * k, y: height / 2 - cy * k, k };
  }
}

/** Normaliza para busca: minúsculas + remove acentos. */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}
