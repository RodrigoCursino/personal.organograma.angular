import { type OrgNodeData } from '../organization-chart';

/** JSON de exemplo: holding com empresas filhas e sócios. */
export const MOCK_ORG_DATA: OrgNodeData[] = [
  {
    id: '1',
    name: 'Empresa Holding',
    type: 'holding',
    children: [
      {
        id: '2',
        name: 'Empresa Filha A',
        type: 'empresa',
        children: [
          {
            id: '3',
            name: 'Sócio João Silva',
            type: 'sociedade',
            children: [
              { id: '3.1', name: 'Participação Alfa', type: 'empresa', children: [] },
              { id: '3.2', name: 'Participação Beta', type: 'empresa', children: [] },
            ],
          },
          { id: '4', name: 'Sócia Maria Souza', type: 'sociedade', children: [] },
        ],
      },
      {
        id: '5',
        name: 'Empresa Filha B',
        type: 'empresa',
        children: [
          {
            id: '6',
            name: 'Subsidiária B1',
            type: 'empresa',
            children: [
              { id: '7', name: 'Sócio Carlos Lima', type: 'sociedade', children: [] },
              { id: '8', name: 'Sócio Ana Costa', type: 'sociedade', children: [] },
            ],
          },
          { id: '9', name: 'Subsidiária B2', type: 'empresa', children: [] },
        ],
      },
      {
        id: '10',
        name: 'Empresa Filha C',
        type: 'empresa',
        children: [
          { id: '11', name: 'Sócio Pedro Alves', type: 'sociedade', children: [] },
        ],
      },
    ],
  },
];

/**
 * Gera uma árvore grande (milhares de nós) para testar performance/culling.
 * Ex.: generateLargeTree(4, 6) ≈ 1555 nós.
 */
export function generateLargeTree(depth: number, breadth: number): OrgNodeData[] {
  let counter = 0;
  const types = ['holding', 'empresa', 'sociedade'] as const;
  const build = (level: number): OrgNodeData => {
    const id = `n${counter++}`;
    const node: OrgNodeData = {
      id,
      name: `Nó ${id}`,
      type: types[level % types.length],
      children: [],
    };
    if (level < depth) {
      for (let i = 0; i < breadth; i++) node.children!.push(build(level + 1));
    }
    return node;
  };
  return [build(0)];
}
