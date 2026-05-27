import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
} from '@angular/core';

/** Barra de ferramentas: busca, zoom, fit e expandir/colapsar tudo. */
@Component({
  selector: 'app-organization-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './organization-toolbar.component.html',
  styleUrl: './organization-toolbar.component.scss',
})
export class OrganizationToolbarComponent implements OnDestroy {
  @Input() zoomPercent = 100;
  @Input() resultCount = 0;
  @Input() searching = false;

  @Output() readonly zoomIn = new EventEmitter<void>();
  @Output() readonly zoomOut = new EventEmitter<void>();
  @Output() readonly fit = new EventEmitter<void>();
  @Output() readonly expandAll = new EventEmitter<void>();
  @Output() readonly collapseAll = new EventEmitter<void>();
  @Output() readonly searchChange = new EventEmitter<string>();

  private debounce?: ReturnType<typeof setTimeout>;

  onSearchInput(value: string): void {
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.searchChange.emit(value), 200);
  }

  ngOnDestroy(): void {
    clearTimeout(this.debounce);
  }
}
