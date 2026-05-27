import {
  ChangeDetectionStrategy,
  Component,
  computed,
  EventEmitter,
  Input,
  Output,
  signal,
} from '@angular/core';
import {
  type OrgBounds,
  type OrgChartConfig,
  type OrgChartNode,
  type OrgTransform,
} from '../../models/org-node.model';

/** Posição/dimensão de um retângulo no espaço do minimapa. */
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Minimapa: visão geral do organograma + retângulo da viewport atual. */
@Component({
  selector: 'app-minimap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './minimap.component.html',
  styleUrl: './minimap.component.scss',
})
export class MinimapComponent {
  private readonly MAP_W = 200;
  private readonly MAP_H = 140;
  private readonly PAD = 8;

  private readonly _nodes = signal<readonly OrgChartNode[]>([]);
  private readonly _bounds = signal<OrgBounds | null>(null);
  private readonly _transform = signal<OrgTransform>({ x: 0, y: 0, k: 1 });
  private readonly _viewport = signal<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  private readonly _config = signal<OrgChartConfig | null>(null);

  @Input({ required: true }) set nodes(v: readonly OrgChartNode[]) {
    this._nodes.set(v);
  }
  @Input({ required: true }) set bounds(v: OrgBounds) {
    this._bounds.set(v);
  }
  @Input({ required: true }) set transform(v: OrgTransform) {
    this._transform.set(v);
  }
  @Input({ required: true }) set viewport(v: { width: number; height: number }) {
    this._viewport.set(v);
  }
  @Input({ required: true }) set config(v: OrgChartConfig) {
    this._config.set(v);
  }

  /** Emite o ponto-alvo (no espaço do canvas) ao clicar no minimapa. */
  @Output() readonly navigate = new EventEmitter<{ x: number; y: number }>();

  readonly mapWidth = this.MAP_W;
  readonly mapHeight = this.MAP_H;

  /** Escala que encaixa os bounds dentro do minimapa. */
  private readonly scale = computed(() => {
    const b = this._bounds();
    if (!b || b.width === 0 || b.height === 0) return 1;
    return Math.min(
      (this.MAP_W - this.PAD * 2) / b.width,
      (this.MAP_H - this.PAD * 2) / b.height,
    );
  });

  /** Nós convertidos para o espaço do minimapa. */
  readonly dots = computed<Rect[]>(() => {
    const b = this._bounds();
    const cfg = this._config();
    if (!b || !cfg) return [];
    const s = this.scale();
    return this._nodes().map((n) => ({
      x: this.PAD + (n.x - b.minX) * s,
      y: this.PAD + (n.y - b.minY) * s,
      width: Math.max(2, cfg.nodeWidth * s),
      height: Math.max(2, cfg.nodeHeight * s),
    }));
  });

  /** Retângulo que representa a viewport atual sobre o mapa. */
  readonly viewportRect = computed<Rect>(() => {
    const b = this._bounds();
    const vp = this._viewport();
    const t = this._transform();
    if (!b) return { x: 0, y: 0, width: 0, height: 0 };
    const s = this.scale();
    // Canto superior-esquerdo da viewport no espaço do canvas.
    const canvasX = -t.x / t.k;
    const canvasY = -t.y / t.k;
    return {
      x: this.PAD + (canvasX - b.minX) * s,
      y: this.PAD + (canvasY - b.minY) * s,
      width: (vp.width / t.k) * s,
      height: (vp.height / t.k) * s,
    };
  });

  onClick(event: MouseEvent): void {
    const b = this._bounds();
    if (!b) return;
    const svg = event.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const s = this.scale();
    const canvasX = b.minX + (event.clientX - r.left - this.PAD) / s;
    const canvasY = b.minY + (event.clientY - r.top - this.PAD) / s;
    this.navigate.emit({ x: canvasX, y: canvasY });
  }
}
