# Organograma

Aplicação Angular que renderiza um **organograma empresarial interativo** a partir de um JSON
hierárquico. O coração do projeto é o componente standalone reutilizável
[`organization-chart`](src/app/organization-chart/README.md).

Construído com Angular 21 (standalone + SSR), `d3-hierarchy` (layout) e `d3-zoom` (zoom/pan).

## Funcionalidades

- **Árvore hierárquica** com conexões desenhadas dinamicamente e suporte a múltiplas raízes.
- **Colapsar/expandir** nós com animação suave.
- **Zoom e pan** via scroll do mouse, trackpad, arrastar o canvas e botões `+` / `−`.
- **Busca por nome** com destaque dos resultados e esmaecimento dos demais.
- **Destaque do caminho** hierárquico ao selecionar um nó.
- **Mini mapa** de navegação com retângulo da viewport.
- **Dark mode** e cores distintas por tipo de nó (`holding`, `empresa`, `sociedade`).
- **Performance**: `OnPush`, signals, `trackBy` e culling de viewport (suporta milhares de nós).
- **SSR-friendly** e acessibilidade básica (`role="tree"`, `aria-expanded`, navegação por teclado).

## Pré-requisitos

- Node.js 20+ (testado com Node 22)
- npm 10+

## Como começar

```bash
npm install
npm start          # ou: ng serve
```

Abra `http://localhost:4200/`. A aplicação de demonstração carrega um mock
([`org-data.mock.ts`](src/app/mock/org-data.mock.ts)) e inclui um toggle de tema claro/escuro.

## Scripts

| Comando         | Descrição                                              |
| --------------- | ------------------------------------------------------ |
| `npm start`     | Servidor de desenvolvimento com hot reload.            |
| `npm run build` | Build de produção (browser + servidor SSR) em `dist/`. |
| `npm test`      | Testes unitários (Vitest).                             |

## Uso do componente

```ts
import { OrganizationChartComponent, type OrgNodeData } from './organization-chart';

@Component({
  imports: [OrganizationChartComponent],
  template: `
    <app-organization-chart
      [data]="data"
      [darkMode]="dark"
      (nodeSelected)="onSelect($event)"
    />
  `,
})
export class Page {
  data: OrgNodeData[] = [
    { id: '1', name: 'Holding', type: 'holding', children: [
      { id: '2', name: 'Filha A', type: 'empresa', children: [] },
    ]},
  ];
}
```

> O componente ocupa 100% do contêiner pai — garanta que ele tenha altura definida.

### API

| Entrada/Saída    | Tipo                      | Descrição                                        |
| ---------------- | ------------------------- | ------------------------------------------------ |
| `[data]`         | `OrgNodeData[]`           | JSON hierárquico (suporta múltiplas raízes).     |
| `[config]`       | `Partial<OrgChartConfig>` | Espaçamento, limites de zoom, margem de culling. |
| `[darkMode]`     | `boolean`                 | Alterna o tema escuro.                           |
| `(nodeSelected)` | `OrgChartNode`            | Emitido ao selecionar um nó.                     |

## Estrutura do projeto

```
src/app/
  organization-chart/        # Componente reutilizável (lib)
    models/                  # Interfaces e tipos fortemente tipados
    services/                # OrgChartStore (estado com signals)
    utils/                   # Layout (d3-hierarchy) e culling de viewport (puros, SSR-safe)
    components/              # organization-chart, org-node, chart-toolbar, minimap
    index.ts                 # Barrel export público
    README.md                # Documentação detalhada da arquitetura
  mock/org-data.mock.ts      # JSON de exemplo + gerador de árvore grande
  app.*                      # App de demonstração
```

A documentação completa da arquitetura, de como adicionar novos tipos de nós e das otimizações de
performance está em [`src/app/organization-chart/README.md`](src/app/organization-chart/README.md).

## Tecnologias

- [Angular 21](https://angular.dev) — standalone components, signals, SSR
- [d3-hierarchy](https://github.com/d3/d3-hierarchy) — cálculo do layout em árvore
- [d3-zoom](https://github.com/d3/d3-zoom) — zoom e pan
- [@angular/cdk](https://material.angular.io/cdk) — utilitários de acessibilidade
