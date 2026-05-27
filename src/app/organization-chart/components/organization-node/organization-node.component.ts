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
  COMPANY_TYPE_LABEL,
  type OrgChartNode,
} from '../../models/org-node.model';
import { documentLabel, formatDocument } from '../../utils/document.util';

/**
 * Card de um nó (PF/PJ), renderizado como um grupo SVG (`<g>`).
 * OnPush + entradas imutáveis garantem re-render mínimo.
 *
 * Usa seletor de atributo em `g` para participar do namespace SVG do pai.
 */
@Component({
  selector: 'g[appOrganizationNode]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './organization-node.component.html',
  styleUrl: './organization-node.component.scss',
})
export class OrganizationNodeComponent {
  @Input({ required: true }) node!: OrgChartNode;
  @Input() width = 248;
  @Input() height = 104;
  @Input() selected = false;
  @Input() inPath = false;
  @Input() matched = false;
  /** Esmaece o nó (busca ativa sem match, ou painel aberto). */
  @Input() dimmed = false;

  @Output() readonly selectNode = new EventEmitter<string>();
  @Output() readonly toggleNode = new EventEmitter<string>();

  /** Posiciona o card via CSS transform (anima suavemente no relayout). */
  @HostBinding('style.transform') get transform(): string {
    return `translate(${this.node.x}px, ${this.node.y}px)`;
  }
  @HostBinding('class') get hostClass(): string {
    const d = this.node.data;
    const c = [`entity-${d.entityType}`];
    if (d.entityType === 'company' && d.companyType) c.push(`company-${d.companyType}`);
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
    return `${this.node.data.name}, ${this.typeLabel}, ${this.documentKindLabel} ${this.documentFormatted}`;
  }

  get isCompany(): boolean {
    return this.node.data.entityType === 'company';
  }

  get typeLabel(): string {
    const d = this.node.data;
    if (d.entityType === 'company') {
      return d.companyType ? COMPANY_TYPE_LABEL[d.companyType] : 'Empresa';
    }
    return d.role ?? 'Pessoa Física';
  }

  /** Participação societária na empresa mãe, formatada (ou null). */
  get ownershipLabel(): string | null {
    const o = this.node.data.ownership;
    return o == null ? null : `${o}%`;
  }

  get documentFormatted(): string {
    return formatDocument(this.node.data.document);
  }

  get documentKindLabel(): string {
    return documentLabel(this.node.data.document);
  }

  get displayName(): string {
    const max = 26;
    const name = this.node.data.name;
    return name.length > max ? name.slice(0, max - 1) + '…' : name;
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
