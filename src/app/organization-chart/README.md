# organization-chart

Componente Angular standalone para **análise societária**: renderiza um organograma interativo de
pessoas físicas (PF) e jurídicas (PJ) a partir de um JSON hierárquico, com painel lateral de
detalhes. Pronto para produção: SSR-friendly, `OnPush`, tipagem forte e suporte a milhares de nós
via culling de viewport.

## Uso

```ts
import { OrganizationChartComponent, type OrgNodeData } from './organization-chart';

@Component({
  imports: [OrganizationChartComponent],
  template: `
    <app-organization-chart
      [data]="data"
      [darkMode]="dark"
      [showBackdrop]="true"
      (nodeSelected)="onSelect($event)"
    />
  `,
})
export class Page {
  data: OrgNodeData[] = [/* ... */];
}
```

O host ocupa 100% do contêiner pai — garanta que ele tenha altura definida.

### API

| Entrada/Saída    | Tipo                      | Descrição                                        |
| ---------------- | ------------------------- | ------------------------------------------------ |
| `[data]`         | `OrgNodeData[]`           | JSON hierárquico (suporta múltiplas raízes).     |
| `[config]`       | `Partial<OrgChartConfig>` | Espaçamento, limites de zoom, margem de culling. |
| `[darkMode]`     | `boolean`                 | Alterna o tema escuro.                           |
| `[showBackdrop]` | `boolean`                 | Backdrop atrás do painel lateral (padrão true).  |
| `(nodeSelected)` | `OrgChartNode`            | Emitido ao selecionar um nó.                     |

### Formato do JSON

```jsonc
[{
  "id": "1",
  "name": "Holding XPTO",
  "document": "12.345.678/0001-99",   // CPF ou CNPJ (formatado ou só dígitos)
  "entityType": "company",             // 'company' | 'person'
  "companyType": "holding",            // só PJ: holding|matriz|filial|subsidiaria|spe
  "role": "Sócio",                     // só PF: cargo/função
  "ownership": 60,                      // participação societária (%)
  "linkedCompany": "…",                // empresa vinculada
  "email": "…", "phone": "…", "address": "…",
  "children": [ /* ... */ ]
}]
```

## Arquitetura

Separação em camadas, sem acoplamento ao DOM na lógica de negócio:

- **`models/`** — interfaces fortemente tipadas. `OrgNodeData` (entrada) vs. `OrgChartNode`
  (interno, com layout + referência ao `data`). `EntityType` distingue PF/PJ; `CompanyType` é
  extensível.
- **`utils/`** — funções **puras** (testáveis e SSR-safe):
  - `layout.util.ts` — `d3-hierarchy` posiciona a árvore (raiz sintética p/ múltiplas raízes) e
    gera os paths (Bézier vertical) das conexões.
  - `viewport.util.ts` — culling (nós na viewport), fit e center.
  - `document.util.ts` — detecção e formatação de CPF/CNPJ.
- **`services/org-chart.store.ts`** — **estado centralizado** com signals: dados, colapsados,
  seleção, **drawer**, **histórico**, busca e transform (zoom). Tudo derivado é `computed`
  (layout, links, breadcrumb, nós relacionados, destaque). Provido por instância de componente.
- **`components/`**:
  - `organization-chart` — container. Única camada que toca o DOM: liga `d3-zoom` ao `<svg>`
    **apenas no browser** (`afterNextRender` + `isPlatformBrowser`), mede a viewport com
    `ResizeObserver`, aplica o transform a um único `<g>` e orquestra o painel.
  - `organization-node` — card de um nó como `<g>` SVG (`g[appOrganizationNode]`), com ícone
    PF/PJ, CPF/CNPJ e estilo distinto por tipo.
  - `organization-toolbar` — busca (debounce) + zoom + expandir/colapsar.
  - `organization-sidebar` — drawer de detalhes (ver abaixo).
  - `minimap` — visão geral + retângulo da viewport.

### Painel lateral (`organization-sidebar`)

- **Animação** de slide + fade via **Angular Animations** (`:enter`/`:leave`).
- **Acessibilidade**: focus trap com `cdkTrapFocus` (CDK a11y), fechamento por **ESC**
  (listener em nível de documento), `role="dialog"` + `aria-modal`.
- **Responsivo**: largura `clamp(350px, 32vw, 500px)` no desktop; 100% em telas ≤ 640px, com
  **swipe-to-close** (gestos de toque).
- **Skeleton loading** enquanto "carrega" os detalhes (simula busca assíncrona via `effect`).
- Exibe: documento, métricas (participação, vínculos), cargo, empresa vinculada, endereço,
  telefone, email, **nós relacionados** (controladora + filhos clicáveis), **breadcrumb**
  hierárquico e **histórico** de seleção. Botão **"Centralizar nó"**.

### Ícones

Ícones são **SVG inline** (sem dependência externa) — decisão de performance: os nós no canvas são
desenhados aos milhares, e instanciar componentes de biblioteca de ícones por nó seria custoso.
Inline SVG anima no hover via CSS e é SSR-safe.

## Como adicionar novos tipos de empresa

1. Adicione o literal a `CompanyType` em `models/org-node.model.ts`.
2. Adicione o rótulo em `COMPANY_TYPE_LABEL`.
3. (Opcional) defina cores `--node-accent`/`--node-bg`/`--node-border` no SCSS do nó.

Nenhuma mudança de lógica é necessária.

## Otimizações de performance

- **`ChangeDetectionStrategy.OnPush`** em todos os componentes.
- **Signals + `computed`** para reatividade de granularidade fina.
- **`@for (... ; track id)`** — equivalente de `trackBy`, evita recriar nós do DOM.
- **Culling de viewport** — só os nós visíveis (+ margem) são renderizados (lazy rendering).
- **Painel montado sob demanda** (`@if`) — abrir/fechar não re-renderiza a árvore; o esmaecimento
  usa apenas troca de classe CSS.
- **Transform único** — zoom/pan aplicam um `transform` a um só `<g>` (composição na GPU).
- **Coalescência por `requestAnimationFrame`** — atualizações de transform durante o pan são
  agrupadas em um frame.

## SSR

Layout é JavaScript puro e roda no servidor (markup inicial renderizado). Acessos ao DOM (`d3-zoom`,
`ResizeObserver`, timers do skeleton) são adiados para o browser via `afterNextRender` /
`isPlatformBrowser`. O painel só é montado após interação, então não existe no SSR.
