# organization-chart

Componente Angular standalone para renderizar um **organograma empresarial interativo** a partir
de um JSON hierárquico. Pronto para produção: SSR-friendly, `OnPush`, tipagem forte e suporte a
milhares de nós via culling de viewport.

## Uso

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
  data: OrgNodeData[] = [/* ... */];
}
```

O host do componente ocupa 100% do contêiner pai — garanta que ele tenha altura definida.

### API

| Entrada/Saída    | Tipo                          | Descrição                                  |
| ---------------- | ----------------------------- | ------------------------------------------ |
| `[data]`         | `OrgNodeData[]`               | JSON hierárquico (suporta múltiplas raízes). |
| `[config]`       | `Partial<OrgChartConfig>`     | Espaçamento, limites de zoom, margem de culling. |
| `[darkMode]`     | `boolean`                     | Alterna o tema escuro.                     |
| `(nodeSelected)` | `OrgChartNode`                | Emitido ao selecionar um nó.               |

### Formato do JSON

```jsonc
[{ "id": "1", "name": "Holding", "type": "holding", "children": [
  { "id": "2", "name": "Filha A", "type": "empresa", "children": [] }
]}]
```

## Arquitetura

Separação em camadas, sem acoplamento ao DOM na lógica de negócio:

- **`models/`** — interfaces fortemente tipadas. `OrgNodeData` (entrada) vs. `OrgChartNode`
  (interno, já posicionado). Tipos extensíveis via union `OrgNodeType`.
- **`utils/`** — funções **puras** (testáveis e SSR-safe):
  - `layout.util.ts` — usa `d3-hierarchy` para posicionar a árvore (raiz sintética para múltiplas
    raízes) e gera os paths (Bézier vertical) das conexões.
  - `viewport.util.ts` — culling (quais nós estão na viewport) e cálculo de fit/center.
- **`services/org-chart.store.ts`** — estado reativo com **signals**: dados, colapsados, seleção,
  busca e transform. Todo o layout/links/destaque é `computed` derivado — recalcula só quando as
  dependências mudam. Provido por instância de componente (`providers: [OrgChartStore]`).
- **`components/`**:
  - `organization-chart` — container. Único responsável por DOM/zoom: liga `d3-zoom` ao `<svg>`
    **apenas no browser** (`afterNextRender` + `isPlatformBrowser`), mede a viewport com
    `ResizeObserver` e aplica o transform a um único `<g>`.
  - `org-node` — card de um nó como `<g>` SVG (seletor de atributo `g[appOrgNode]`).
  - `chart-toolbar` — busca (debounce) + zoom + expandir/colapsar.
  - `minimap` — visão geral + retângulo da viewport.

**Fluxo de dados:** `data` → `store` → `computed(layout)` → template (`@for`). Eventos de UI
(zoom/pan) atualizam `store.transform`; eventos de nó atualizam `collapsedIds`/`selectedId`.

## Como adicionar novos tipos de nós

1. Adicione o literal ao union em `models/org-node.model.ts`:
   ```ts
   export type OrgNodeType = 'holding' | 'empresa' | 'sociedade' | 'fundo';
   ```
2. Adicione o rótulo em `NODE_TYPE_LABEL`.
3. Defina as cores no `org-node.component.scss` (tema claro e escuro):
   ```scss
   :host.type-fundo { --node-accent: #b45309; --node-bg: #fffbeb; --node-border: #fde68a; }
   :host-context(.org-dark).type-fundo { --node-accent: #fbbf24; --node-bg: #422006; --node-border: #b45309; }
   ```

Nenhuma mudança de lógica é necessária — o layout e a renderização são genéricos.

## Otimizações de performance

- **`ChangeDetectionStrategy.OnPush`** em todos os componentes.
- **Signals + `computed`** para reatividade de granularidade fina (sem `zone`-thrash).
- **`@for (... ; track id)`** — equivalente de `trackBy`, evita recriar nós do DOM.
- **Culling de viewport** — só os nós dentro da área visível (+ margem) são renderizados
  (lazy rendering), suportando milhares de nós.
- **Transform único** — zoom/pan aplicam um `transform` a um só `<g>` (composição na GPU),
  sem recalcular o layout.
- **Coalescência por `requestAnimationFrame`** — atualizações de transform durante o pan são
  agrupadas em um frame para não saturar o ciclo de detecção de mudanças.

## SSR

A lógica de layout é JavaScript puro e roda no servidor (o markup inicial é renderizado).
Acessos ao DOM (`d3-zoom`, `ResizeObserver`) são adiados para o browser via `afterNextRender` /
`isPlatformBrowser`, então não há erros em ambiente sem `window`.
