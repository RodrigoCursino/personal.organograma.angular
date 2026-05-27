import {
  animate,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { A11yModule } from '@angular/cdk/a11y';
import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import {
  COMPANY_TYPE_LABEL,
  ENTITY_TYPE_LABEL,
  type BreadcrumbItem,
  type OrgChartNode,
} from '../../models/org-node.model';
import { documentLabel, formatDocument } from '../../utils/document.util';

/**
 * Painel lateral (drawer) de detalhes do nó selecionado.
 *
 * - Slide + fade via Angular Animations.
 * - Focus trap + ESC + restauração de foco via CDK a11y.
 * - Swipe-to-close em telas pequenas.
 * - Skeleton enquanto "carrega" os detalhes (simula busca assíncrona).
 *
 * Montado condicionalmente pelo container, então só existe no browser.
 */
@Component({
  selector: 'app-organization-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [A11yModule],
  templateUrl: './organization-sidebar.component.html',
  styleUrl: './organization-sidebar.component.scss',
  animations: [
    trigger('slide', [
      transition(':enter', [
        style({ transform: 'translateX(100%)' }),
        animate('260ms cubic-bezier(0.22, 0.61, 0.36, 1)', style({ transform: 'translateX(0)' })),
      ]),
      transition(':leave', [
        animate('220ms cubic-bezier(0.55, 0, 0.68, 0.19)', style({ transform: 'translateX(100%)' })),
      ]),
    ]),
    trigger('fade', [
      transition(':enter', [style({ opacity: 0 }), animate('220ms ease', style({ opacity: 1 }))]),
      transition(':leave', [animate('200ms ease', style({ opacity: 0 }))]),
    ]),
  ],
})
export class OrganizationSidebarComponent {
  private readonly platformId = inject(PLATFORM_ID);

  // --- Entradas (signal inputs) ---
  readonly node = input.required<OrgChartNode>();
  readonly parent = input<OrgChartNode | null>(null);
  readonly children = input<OrgChartNode[]>([]);
  readonly breadcrumb = input<BreadcrumbItem[]>([]);
  readonly history = input<OrgChartNode[]>([]);
  /** Exibir backdrop semitransparente atrás do painel. */
  readonly showBackdrop = input<boolean>(true);

  // --- Saídas ---
  readonly closePanel = output<void>();
  readonly selectNode = output<string>();
  readonly centerNode = output<string>();

  // --- Skeleton / carregamento assíncrono simulado ---
  readonly loading = signal<boolean>(false);
  private loadTimer?: ReturnType<typeof setTimeout>;

  // --- Swipe ---
  private touchStartX = 0;
  private touchDeltaX = 0;
  readonly dragOffset = signal<number>(0);

  constructor() {
    // Reinicia o skeleton sempre que o nó selecionado muda.
    effect(() => {
      const id = this.node().id;
      void id;
      if (!isPlatformBrowser(this.platformId)) return;
      this.loading.set(true);
      clearTimeout(this.loadTimer);
      this.loadTimer = setTimeout(() => this.loading.set(false), 420);
    });
  }

  // --- Dados derivados para o template ---
  readonly d = computed(() => this.node().data);
  readonly isCompany = computed(() => this.d().entityType === 'company');
  readonly documentFormatted = computed(() => formatDocument(this.d().document));
  readonly documentKindLabel = computed(() => documentLabel(this.d().document));
  readonly entityLabel = computed(() => ENTITY_TYPE_LABEL[this.d().entityType]);
  readonly subtypeLabel = computed(() => {
    const data = this.d();
    if (data.entityType === 'company') {
      return data.companyType ? COMPANY_TYPE_LABEL[data.companyType] : 'Empresa';
    }
    return data.role ?? null;
  });
  readonly initials = computed(() =>
    this.d()
      .name.split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join(''),
  );
  readonly linkCount = computed(() => this.children().length);

  // --- Ações ---
  onClose(): void {
    this.closePanel.emit();
  }
  onCenter(): void {
    this.centerNode.emit(this.node().id);
  }
  onSelectRelated(id: string): void {
    this.selectNode.emit(id);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.onClose();
  }

  // --- Swipe-to-close (mobile) ---
  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.touches[0].clientX;
    this.touchDeltaX = 0;
  }
  onTouchMove(event: TouchEvent): void {
    this.touchDeltaX = event.touches[0].clientX - this.touchStartX;
    if (this.touchDeltaX > 0) this.dragOffset.set(this.touchDeltaX);
  }
  onTouchEnd(): void {
    if (this.touchDeltaX > 90) {
      this.onClose();
    }
    this.dragOffset.set(0);
  }
}
