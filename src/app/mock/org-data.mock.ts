import { type EntityType, type OrgNodeData } from '../organization-chart';

/** JSON de exemplo: holding societária com empresas e sócios (PF/PJ). */
export const MOCK_ORG_DATA: OrgNodeData[] = [
  {
    id: '1',
    name: 'Holding XPTO Participações S.A.',
    document: '12.345.678/0001-99',
    entityType: 'company',
    companyType: 'holding',
    email: 'contato@holdingxpto.com.br',
    phone: '(11) 3000-1000',
    address: 'Av. Paulista, 1000 — São Paulo / SP',
    children: [
      {
        id: '2',
        name: 'XPTO Tecnologia Ltda.',
        document: '5C.6M3.KB7/0001-44',
        entityType: 'company',
        companyType: 'subsidiaria',
        email: 'contato@xptotech.com.br',
        phone: '(11) 3000-2000',
        address: 'Rua Vergueiro, 500 — São Paulo / SP',
        linkedCompany: 'Holding XPTO Participações S.A.',
        ownership: 100,
        children: [
          {
            id: '3',
            name: 'João da Silva',
            document: '123.456.789-00',
            entityType: 'person',
            role: 'Sócio-Administrador',
            ownership: 60,
            linkedCompany: 'XPTO Tecnologia Ltda.',
            email: 'joao.silva@xptotech.com.br',
            phone: '(11) 98888-1111',
            address: 'São Paulo / SP',
            children: [],
          },
          {
            id: '4',
            name: 'Maria Souza',
            document: '987.654.321-00',
            entityType: 'person',
            role: 'Sócia',
            ownership: 40,
            linkedCompany: 'XPTO Tecnologia Ltda.',
            email: 'maria.souza@xptotech.com.br',
            phone: '(11) 97777-2222',
            children: [],
          },
        ],
      },
      {
        id: '5',
        name: 'XPTO Logística S.A.',
        document: '34.567.890/0001-21',
        entityType: 'company',
        companyType: 'subsidiaria',
        email: 'contato@xptolog.com.br',
        phone: '(21) 4000-3000',
        address: 'Av. Brasil, 2000 — Rio de Janeiro / RJ',
        linkedCompany: 'Holding XPTO Participações S.A.',
        ownership: 80,
        children: [
          {
            id: '6',
            name: 'XPTO Log Filial Nordeste',
            document: '34.567.890/0002-02',
            entityType: 'company',
            companyType: 'filial',
            address: 'Recife / PE',
            linkedCompany: 'XPTO Logística S.A.',
            children: [
              {
                id: '7',
                name: 'Carlos Lima',
                document: '111.222.333-44',
                entityType: 'person',
                role: 'Diretor de Operações',
                ownership: 15,
                linkedCompany: 'XPTO Logística S.A.',
                email: 'carlos.lima@xptolog.com.br',
                phone: '(81) 96666-3333',
                children: [],
              },
              {
                id: '8',
                name: 'Ana Costa',
                document: '555.666.777-88',
                entityType: 'person',
                role: 'Sócia Minoritária',
                ownership: 5,
                linkedCompany: 'XPTO Logística S.A.',
                email: 'ana.costa@xptolog.com.br',
                phone: '(81) 95555-4444',
                children: [],
              },
            ],
          },
          {
            id: '9',
            name: 'XPTO Log SPE 01',
            document: '45.678.901/0001-32',
            entityType: 'company',
            companyType: 'spe',
            address: 'Rio de Janeiro / RJ',
            linkedCompany: 'XPTO Logística S.A.',
            ownership: 100,
            children: [],
          },
        ],
      },
      {
        id: '10',
        name: 'XPTO Imobiliária Ltda.',
        document: '56.789.012/0001-43',
        entityType: 'company',
        companyType: 'matriz',
        email: 'contato@xptoimob.com.br',
        phone: '(11) 3000-4000',
        address: 'Rua Augusta, 300 — São Paulo / SP',
        linkedCompany: 'Holding XPTO Participações S.A.',
        ownership: 70,
        children: [
          {
            id: '11',
            name: 'Pedro Alves',
            document: '222.333.444-55',
            entityType: 'person',
            role: 'Sócio',
            ownership: 30,
            linkedCompany: 'XPTO Imobiliária Ltda.',
            email: 'pedro.alves@xptoimob.com.br',
            phone: '(11) 94444-5555',
            children: [],
          },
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
  const build = (level: number): OrgNodeData => {
    const id = `n${counter++}`;
    const entityType: EntityType = level >= depth ? 'person' : 'company';
    const node: OrgNodeData = {
      id,
      name: entityType === 'person' ? `Sócio ${id}` : `Empresa ${id}`,
      document:
        entityType === 'person'
          ? '12345678900'
          : '12345678000199',
      entityType,
      companyType: entityType === 'company' ? (level === 0 ? 'holding' : 'subsidiaria') : undefined,
      role: entityType === 'person' ? 'Sócio' : undefined,
      ownership: Math.round((100 / breadth) * 10) / 10,
      children: [],
    };
    if (level < depth) {
      for (let i = 0; i < breadth; i++) node.children!.push(build(level + 1));
    }
    return node;
  };
  return [build(0)];
}
