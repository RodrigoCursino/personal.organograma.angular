import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostBinding,
  HostListener,
  Input,
  Output,
} from '@angular/core';
import {
  NODE_TYPE_LABEL,
  type OrgChartNode,
} from '../../models/org-node.model';

/**
 * Card de um nó, renderizado como um grupo SVG (`<g>`).
 * OnPush + entradas imutáveis garantem re-render mínimo.
 *
 * Usa seletor de atributo em `g` para participar do namespace SVG do pai.
 */
@Component({
  selector: 'g[appOrgNode]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './org-node.component.html',
  styleUrl: './org-node.component.scss',
})
export class OrgNodeComponent {
  @Input({ required: true }) node!: OrgChartNode;
  @Input() width = 200;
  @Input() height = 72;
  @Input() selected = false;
  @Input() inPath = false;
  @Input() matched = false;
  /** Esmaece nós que não casam com a busca ativa. */
  @Input() dimmed = false;

  @Output() readonly selectNode = new EventEmitter<string>();
  @Output() readonly toggleNode = new EventEmitter<string>();

  /** Posiciona o card via CSS transform (anima suavemente no relayout). */
  @HostBinding('style.transform') get transform(): string {
    return `translate(${this.node.x}px, ${this.node.y}px)`;
  }
  @HostBinding('class') get hostClass(): string {
    const c = [`type-${this.node.type}`];
    if (this.selected) c.push('is-selected');
    if (this.inPath) c.push('in-path');
    if (this.matched) c.push('is-matched');
    if (this.dimmed) c.push('is-dimmed');
    return c.join(' ');
  }
  @HostBinding('attr.role') readonly role = 'treeitem';
  @HostBinding('attr.tabindex') readonly tabindex = 0;
  @HostBinding('attr.aria-expanded') get ariaExpanded(): boolean | null {
    return this.node.hasChildren ? !this.node.collapsed : null;
  }
  @HostBinding('attr.aria-label') get ariaLabel(): string {
    return `${this.node.name}, ${this.typeLabel}`;
  }

  get typeLabel(): string {
    return NODE_TYPE_LABEL[this.node.type];
  }

  get displayName(): string {
    const max = 24;
    return this.node.name.length > max
      ? this.node.name.slice(0, max - 1) + '…'
      : this.node.name;
  }

  onCardClick(event: MouseEvent): void {
    event.stopPropagation();
    this.selectNode.emit(this.node.id);
  }

  onToggle(event: MouseEvent): void {
    event.stopPropagation();
    if (this.node.hasChildren) this.toggleNode.emit(this.node.id);
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.selectNode.emit(this.node.id);
    } else if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      this.node.hasChildren
    ) {
      event.preventDefault();
      this.toggleNode.emit(this.node.id);
    }
  }
}
