import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MOCK_ORG_DATA } from './mock/org-data.mock';
import { OrganizationChartComponent, type OrgChartNode } from './organization-chart';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OrganizationChartComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly data = signal(MOCK_ORG_DATA);
  protected readonly darkMode = signal(false);
  protected readonly selected = signal<OrgChartNode | null>(null);

  protected toggleDark(): void {
    this.darkMode.update((v) => !v);
  }

  protected onNodeSelected(node: OrgChartNode): void {
    this.selected.set(node);
  }
}
