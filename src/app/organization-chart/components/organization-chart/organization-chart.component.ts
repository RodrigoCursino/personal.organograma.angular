import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  Output,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { select, type Selection } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import {
  type OrgChartConfig,
  type OrgChartNode,
  type OrgNodeData,
} from '../../models/org-node.model';
import { OrgChartStore } from '../../services/org-chart.store';
import { MinimapComponent } from '../minimap/minimap.component';
import { OrganizationNodeComponent } from '../organization-node/organization-node.component';
import { OrganizationSidebarComponent } from '../organization-sidebar/organization-sidebar.component';
import { OrganizationToolbarComponent } from '../organization-toolbar/organization-toolbar.component';

/**
 * Componente público do organograma.
 *
 * Responsabilidades de UI/DOM (zoom/pan, viewport) ficam aqui; a lógica de
 * estado/layout vive em `OrgChartStore` (SSR-safe). d3-zoom só é ligado no
 * browser, então o markup inicial renderiza no servidor e a interatividade é
 * anexada na hidratação.
 */
@Component({
  selector: 'app-organization-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.org-dark]': 'darkMode' },
  providers: [OrgChartStore],
  imports: [
    OrganizationNodeComponent,
    OrganizationToolbarComponent,
    OrganizationSidebarComponent,
    MinimapComponent,
  ],
  templateUrl: './organization-chart.component.html',
  styleUrl: './organization-chart.component.scss',
})
export class OrganizationChartComponent {
  protected readonly store = inject(OrgChartStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('svgRef') private svgRef?: ElementRef<SVGSVGElement>;

  @Input({ required: true }) set data(value: OrgNodeData[]) {
    this.store.setData(value);
    this.scheduleInitialFit();
  }
  @Input() set config(value: Partial<OrgChartConfig> | undefined) {
    if (value) this.store.setConfig(value);
  }
  @Input() darkMode = false;
  /** Exibir backdrop atrás do painel lateral. */
  @Input() showBackdrop = true;

  @Output() readonly nodeSelected = new EventEmitter<OrgChartNode>();

  private zoomBehavior?: ZoomBehavior<SVGSVGElement, unknown>;
  private svgSelection?: Selection<SVGSVGElement, unknown, null, undefined>;
  private resizeObserver?: ResizeObserver;
  private rafId: number | null = null;
  private pendingTransform: ZoomTransform | null = null;
  private needsInitialFit = true;

  /** transform do <g> derivado do estado (pan + zoom). */
  protected readonly viewportTransform = computed(() => {
    const t = this.store.transform();
    return `translate(${t.x},${t.y}) scale(${t.k})`;
  });

  protected readonly zoomPercent = computed(() =>
    Math.round(this.store.transform().k * 100),
  );

  constructor() {
    afterNextRender(() => {
      this.setupZoom();
      this.observeResize();
      this.measureViewport();
      this.tryInitialFit();
    });
    this.destroyRef.onDestroy(() => this.teardown());
  }

  // --- Setup (browser-only) ---
  private setupZoom(): void {
    if (!this.svgRef) return;
    const svgEl = this.svgRef.nativeElement;
    const cfg = this.store.config();

    this.svgSelection = select(svgEl);
    this.zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([cfg.minZoom, cfg.maxZoom])
      .on('zoom', (event) => this.queueTransform(event.transform));

    this.svgSelection.call(this.zoomBehavior);
    // Desativa o duplo-clique-zoom para não conflitar com a seleção.
    this.svgSelection.on('dblclick.zoom', null);
  }

  private observeResize(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(() => this.measureViewport());
    this.resizeObserver.observe(this.host.nativeElement);
  }

  private measureViewport(): void {
    const el = this.host.nativeElement;
    this.store.setViewportSize(el.clientWidth, el.clientHeight);
  }

  /** Coalesce atualizações de transform em um frame para não saturar a CD. */
  private queueTransform(t: ZoomTransform): void {
    this.pendingTransform = t;
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      const t = this.pendingTransform;
      if (t) this.store.setTransform({ x: t.x, y: t.y, k: t.k });
    });
  }

  // --- Fit inicial ---
  private scheduleInitialFit(): void {
    this.needsInitialFit = true;
    if (isPlatformBrowser(this.platformId)) {
      queueMicrotask(() => this.tryInitialFit());
    }
  }

  private tryInitialFit(): void {
    if (!this.needsInitialFit || !this.zoomBehavior || !this.svgSelection) return;
    const { width, height } = this.store.viewportSize();
    if (width === 0 || height === 0) return;
    this.needsInitialFit = false;
    this.applyTransform(this.store.fitToViewport());
  }

  /** Aplica uma transformação através do d3-zoom (mantém o estado sincronizado). */
  private applyTransform(t: { x: number; y: number; k: number }): void {
    if (!this.zoomBehavior || !this.svgSelection) {
      this.store.setTransform(t);
      return;
    }
    this.svgSelection.call(
      this.zoomBehavior.transform,
      zoomIdentity.translate(t.x, t.y).scale(t.k),
    );
  }

  private teardown(): void {
    this.resizeObserver?.disconnect();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.svgSelection?.on('.zoom', null);
  }

  // --- Handlers de toolbar ---
  protected onZoomIn(): void {
    this.svgSelection?.call(this.zoomBehavior!.scaleBy, 1.25);
  }
  protected onZoomOut(): void {
    this.svgSelection?.call(this.zoomBehavior!.scaleBy, 0.8);
  }
  protected onFit(): void {
    this.applyTransform(this.store.fitToViewport());
  }
  protected onExpandAll(): void {
    this.store.expandAll();
  }
  protected onCollapseAll(): void {
    this.store.collapseAll();
  }
  protected onSearch(term: string): void {
    this.store.search(term);
    const first = this.store.matchedIds().values().next().value;
    if (first) this.centerNode(first);
  }

  // --- Handlers de nós ---
  protected onSelect(id: string): void {
    this.store.select(id);
    this.centerNode(id);
    const node = this.store.getNode(id);
    if (node) this.nodeSelected.emit(node);
  }
  protected onToggle(id: string): void {
    this.store.toggle(id);
  }
  protected onCanvasClick(): void {
    if (this.store.drawerOpen()) this.store.closeDrawer();
  }

  // --- Handlers do painel lateral ---
  protected onSidebarClose(): void {
    this.store.closeDrawer();
  }
  protected onSidebarCenter(id: string): void {
    this.centerNode(id);
  }

  protected onMinimapNavigate(point: { x: number; y: number }): void {
    const { width, height } = this.store.viewportSize();
    const { k } = this.store.transform();
    this.applyTransform({
      x: width / 2 - point.x * k,
      y: height / 2 - point.y * k,
      k,
    });
  }

  private centerNode(id: string): void {
    const t = this.store.transformToCenterNode(id);
    if (t) this.applyTransform(t);
  }

  // --- Helpers de template ---
  protected isInPath(id: string): boolean {
    return this.store.selectedPathIds().has(id);
  }
  protected isMatched(id: string): boolean {
    return this.store.matchedIds().has(id);
  }
  protected isDimmed(id: string): boolean {
    // Esmaece em dois cenários: busca ativa sem match, ou painel aberto fora do caminho.
    if (this.store.searchTerm().length > 0 && !this.store.matchedIds().has(id)) {
      return true;
    }
    if (this.store.dimmedByDrawer() && !this.store.selectedPathIds().has(id)) {
      return true;
    }
    return false;
  }
}
